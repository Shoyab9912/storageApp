import mongoose from "mongoose";
import Directory from "../models/directory.model.js";
import File from "../models/file.model.js";
import Share from "../models/share.model.js";
import { deleteResources } from "../services/s3.service.js";
import { getAccess } from "../utils/access.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../utils/errors.js";
import { updateParentDirectorySize } from "./file.controller.js";

const FILE_BATCH_SIZE = 500;
const DIR_PROJECTION = "name parentDirId userId path size binSize createdAt updatedAt";
const FILE_PROJECTION = "name extension size parentDirId userId createdAt updatedAt";


function parsePaginationQuery(query) {
  const limit = Number.parseInt(query.limit ?? "20", 10);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ValidationError("limit must be between 1 and 100");
  }

  const cursor = query.cursor ?? null;
  if (cursor && !mongoose.Types.ObjectId.isValid(cursor)) {
    throw new ValidationError("Invalid cursor");
  }

  return { cursor, limit };
}

async function resolveDirectoryAccess(user, rawId) {
  const id = rawId ?? user.rootDirId;
  const directory = await Directory.findById(id, DIR_PROJECTION).lean();

  if (!directory) {
    throw new NotFoundError("Directory not found");
  }

  const access = await getAccess({
    userId: user._id,
    resource: directory,
    resourceType: "directory",
  });

  if (!access) {
    throw new ForbiddenError("Directory access denied");
  }

  return { directory, access };
}

async function fetchBreadcrumbs(directory, access, userId) {
  let dirPathIds = directory.path ?? [];

  if (access !== "owner" && dirPathIds.length > 0) {
    const shares = await Share.find(
      {
        resourceId: { $in: dirPathIds },
        resourceType: "directory",
        shareType: "email",
        userId,
      },
      { resourceId: 1 },
    ).lean();

    const sharedSet = new Set(shares.map((s) => s.resourceId.toString()));
    const startIndex = dirPathIds.findIndex((pathId) =>
      sharedSet.has(pathId.toString()),
    );

    dirPathIds =
      startIndex !== -1 ? dirPathIds.slice(startIndex) : [directory._id];
  }

  const dirs = await Directory.find(
    { _id: { $in: dirPathIds } },
    { name: 1 },
  ).lean();

  const dirMap = new Map(dirs.map((d) => [d._id.toString(), d]));
  const ordered = [];

  for (const pathId of dirPathIds) {
    const match = dirMap.get(pathId.toString());
    if (match) ordered.push(match);
  }

  return ordered;
}

async function fetchChildDirectoriesPage(parentDirId, { cursor, limit }) {
  const filter = { parentDirId };

  if (cursor) {
    filter._id = { $gt: new mongoose.Types.ObjectId(cursor) };
  }

  const directories = await Directory.find(filter, DIR_PROJECTION)
    .sort({ _id: 1 })
    .limit(limit + 1)
    .lean();

  const hasMore = directories.length > limit;
  if (hasMore) directories.pop();

  const nextCursor =
    hasMore && directories.length > 0
      ? directories[directories.length - 1]._id.toString()
      : null;

  return {
    directories,
    pagination: { limit, hasMore, nextCursor },
  };
}

async function fetchDirectoryFilesPage(parentDirId, { cursor, limit }) {
  const filter = {
    parentDirId,
    isDeleted: false,
    isUploading: false,
  };

  if (cursor) {
    filter._id = { $gt: new mongoose.Types.ObjectId(cursor) };
  }

  const files = await File.find(filter, FILE_PROJECTION)
    .sort({ _id: 1 })
    .limit(limit + 1)
    .lean();

  const hasMore = files.length > limit;
  if (hasMore) files.pop();

  const nextCursor =
    hasMore && files.length > 0 ? files[files.length - 1]._id.toString() : null;

  return {
    files,
    pagination: { limit, hasMore, nextCursor },
  };
}

// --- Route Controllers ---

const getDirectory = asyncHandler(async (req, res) => {
  const { limit } = parsePaginationQuery(req.query);
  const { directory, access } = await resolveDirectoryAccess(
    req.user,
    req.params.id,
  );

  const [breadcrumbs, childDirectories, directoryFiles] = await Promise.all([
    fetchBreadcrumbs(directory, access, req.user._id),
    fetchChildDirectoriesPage(directory._id, { cursor: null, limit }),
    fetchDirectoryFilesPage(directory._id, { cursor: null, limit }),
  ]);

  return res.status(200).json(
    new ApiResponse(200, "Directory fetched", {
      directory: { ...directory, access },
      breadcrumbs,
      childDirectories,
      directoryFiles,
    }),
  );
});

const getDirectoryFiles = asyncHandler(async (req, res) => {
  const pagination = parsePaginationQuery(req.query);
  const { directory } = await resolveDirectoryAccess(req.user, req.params.id);
  const result = await fetchDirectoryFilesPage(directory._id, pagination);

  return res.status(200).json(new ApiResponse(200, "Files fetched", result));
});

const getChildDirectories = asyncHandler(async (req, res) => {
  const pagination = parsePaginationQuery(req.query);
  const { directory } = await resolveDirectoryAccess(req.user, req.params.id);
  const result = await fetchChildDirectoriesPage(directory._id, pagination);

  return res
    .status(200)
    .json(new ApiResponse(200, "Directories fetched", result));
});

const createDirectory = asyncHandler(async (req, res) => {
  const user = req.user;
  const parentDirId = req.params.parentDirId ?? user.rootDirId;
  const { name } = req.body;

  if (!name || typeof name !== "string" || !name.trim()) {
    throw new ValidationError("Directory name is required");
  }

  const parentDir = await Directory.findById(parentDirId).lean();
  if (!parentDir) {
    throw new NotFoundError("Directory doesn't exist");
  }

  const access = await getAccess({
    userId: user._id,
    resource: parentDir,
    resourceType: "directory",
  });

  if (access !== "owner") {
    throw new ForbiddenError("Only the owner can create directories");
  }

  const documentId = new mongoose.Types.ObjectId();
  const dirPath = parentDir.path ?? [];

  const newDirectory = await Directory.create({
    _id: documentId,
    userId: user._id,
    name: name.trim(),
    parentDirId: parentDir._id,
    path: [...dirPath, documentId],
  });

  return res
    .status(201)
    .json(new ApiResponse(201, "Directory created successfully", newDirectory));
});

const updateDirectoryName = asyncHandler(async (req, res) => {
  const { dirId } = req.params;
  const { newDirName } = req.body;

  if (!newDirName || typeof newDirName !== "string" || !newDirName.trim()) {
    throw new ValidationError("Directory name is required");
  }

  const dirData = await Directory.findById(dirId).lean();
  if (!dirData) {
    throw new NotFoundError("Directory doesn't exist");
  }

  const access = await getAccess({
    userId: req.user._id,
    resource: dirData,
    resourceType: "directory",
  });

  if (access !== "owner" && access !== "editor") {
    throw new ForbiddenError(
      "You don't have permission to rename this directory",
    );
  }

  const updated = await Directory.findOneAndUpdate(
    { _id: dirId },
    { $set: { name: newDirName.trim() } },
    { returnDocument: "after", runValidators: true },
  );

  if (!updated) {
    throw new NotFoundError("Directory doesn't exist");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Directory renamed successfully", updated));
});

const deleteDirRecursively = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const dirData = await Directory.findById(id).lean();
  if (!dirData) {
    throw new NotFoundError("Directory doesn't exist");
  }

  if (!dirData.parentDirId) {
    throw new ForbiddenError("Root directory cannot be deleted");
  }

  const access = await getAccess({
    userId: req.user._id,
    resource: dirData,
    resourceType: "directory",
  });

  if (access !== "owner") {
    throw new ForbiddenError("Only the owner can delete a directory");
  }

  const descendants = await Directory.find(
    { path: dirData._id },
    { _id: 1 },
  ).lean();

  const targetDirIds = descendants.map((d) => d._id);

  let lastFileId = null;
  let hasS3Failures = false;

  while (true) {
    const files = await File.find(
      {
        parentDirId: { $in: targetDirIds },
        isDeleted: false,
        ...(lastFileId && { _id: { $gt: lastFileId } }),
      },
      "_id extension",
    )
      .sort({ _id: 1 })
      .limit(FILE_BATCH_SIZE)
      .lean();

    if (!files.length) break;
    lastFileId = files[files.length - 1]._id;

    const keyToId = new Map(
      files.map(({ _id, extension }) => [`${_id.toString()}${extension}`, _id]),
    );

    const s3Result = await deleteResources(
      Array.from(keyToId.keys()).map((Key) => ({ Key })),
    );

    const failedKeys = new Set((s3Result?.Errors || []).map((e) => e.Key));
    if (failedKeys.size > 0) {
      hasS3Failures = true;
      console.error("[DELETE_DIR] S3 partial failure:", s3Result.Errors);
    }

    const successfulIds = Array.from(keyToId.entries())
      .filter(([key]) => !failedKeys.has(key))
      .map(([, fileId]) => fileId);

    if (successfulIds.length > 0) {
      await mongoose.connection.transaction(async (session) => {
        const toDelete = await File.find(
          { _id: { $in: successfulIds }, isDeleted: false },
          "_id size",
        )
          .session(session)
          .lean();

        if (toDelete.length === 0) return;

        const lockedIds = toDelete.map((f) => f._id);
        const actualFreedBytes = toDelete.reduce((sum, f) => sum + f.size, 0);

        await Share.deleteMany(
          { resourceId: { $in: lockedIds }, resourceType: "file" },
          { session },
        );
        await File.deleteMany({ _id: { $in: lockedIds } }, { session });
        await updateParentDirectorySize(
          dirData._id,
          -actualFreedBytes,
          session,
        );
      });
    }
  }

  if (hasS3Failures) {
    throw new Error(
      "Some files could not be removed from storage. Please try again.",
    );
  }

  await mongoose.connection.transaction(async (session) => {
    await Share.deleteMany(
      { resourceId: { $in: targetDirIds }, resourceType: "directory" },
      { session },
    );

    await Directory.deleteMany({ _id: { $in: targetDirIds } }, { session });
  });

  return res
    .status(200)
    .json(new ApiResponse(200, "Directory deleted successfully"));
});

export {
  createDirectory,
  deleteDirRecursively,
  getChildDirectories,
  getDirectory,
  getDirectoryFiles,
  updateDirectoryName,
};