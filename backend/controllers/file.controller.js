import path from "node:path";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import File from "../models/file.model.js";
import Directory from "../models/directory.model.js";
import Share from "../models/share.model.js";
import {uploadInitiateSchema,moveFileSchema} from "../validators/fileSchema.validator.js";
import {
  BadRequestError,
  NotFoundError,
  ValidationError,
  ForbiddenError,
} from "../utils/errors.js";
import * as z from "zod"
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getAccess } from "../utils/access.js";

import {
  createGetSignedUrl,
  createSignedUrl,
  deleteResource,
  getFileMetaData,
  deleteResources,
} from "../services/s3.service.js";

const MAX_SINGLE_PUT_BYTES = 5 * 1024 ** 3;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;


export async function updateRootBinSize(rootDirId, sizeChange, session = null) {
  if (!rootDirId || !sizeChange) return;

  await Directory.updateOne(
    { _id: rootDirId },
    [
      {
        $set: {
          binSize: {
            $max: [0, { $add: [{ $ifNull: ["$binSize", 0] }, sizeChange] }],
          },
        },
      },
    ],
    { ...(session && { session }), updatePipeline: true },
  );
}

export async function updateParentDirectorySize(
  parentDirId,
  sizeChange,
  session = null,
) {
  if (!parentDirId || !sizeChange) {
    return;
  }

  const parent = await Directory.findById(parentDirId)
    .select("path")
    .session(session)
    .lean();

  if (!parent) {
    return;
  }

  const ids = [...(parent.path || []), parent._id];

  await Directory.updateMany(
    { _id: { $in: ids } },
    [
      {
        $set: {
          size: { $max: [0, { $add: ["$size", sizeChange] }] },
        },
      },
    ],
    { ...(session && { session }), updatePipeline: true },
  );
}

async function reserveStorage({
  directory,
  rootDirId,
  maxStorageInBytes,
  fileSize,
  session,
}) {
  const maxSizeBeforeReserve = maxStorageInBytes - fileSize;
  if (maxSizeBeforeReserve < 0) return false;

  const root = await Directory.findOneAndUpdate(
    {
      _id: rootDirId,
      $expr: {
        $lte: [
          { $add: ["$size", { $ifNull: ["$binSize", 0] }] },
          maxSizeBeforeReserve,
        ],
      },
    },
    { $inc: { size: fileSize } },
    { session },
  );

  if (!root) return false;

  const otherIds = [...directory.path, directory._id].filter(
    (id) => String(id) !== String(rootDirId),
  );

  if (otherIds.length > 0) {
    await Directory.updateMany(
      { _id: { $in: otherIds } },
      { $inc: { size: fileSize } },
      { session },
    );
  }

  return true;
}

async function discardUpload(file) {
  let discarded = false;

  await mongoose.connection.transaction(async (session) => {
    discarded = false;
    const removed = await File.findOneAndDelete(
      { _id: file._id, isUploading: true },
      { session },
    );

    if (!removed) {
      return;
    }

    await updateParentDirectorySize(
      removed.parentDirId,
      -removed.size,
      session,
    );

    discarded = true;
  });

  return discarded;
}

async function deleteShares(resourceId, resourceType, session) {
  await Share.deleteMany({ resourceId, resourceType }, { session });
}

const serveFile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const file = await File.findOne({
    _id: id,
    isDeleted: false,
    isUploading: false,
  });

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  const access = await getAccess({
    userId: req.user._id,
    resource: file,
    resourceType: "file",
  });

  if (!access) {
    throw new ForbiddenError("You don't have access to this file");
  }

  const url = await createGetSignedUrl({
    key: `${file._id}${file.extension}`,
  });

  return res.status(200).json(
    new ApiResponse(200, "File URL generated", {
      url,
      name: file.name,
      extension: file.extension,
    }),
  );
});

const downloadFile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const file = await File.findOne({
    _id: id,
    isDeleted: false,
    isUploading: false,
  });

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  const access = await getAccess({
    userId: req.user._id,
    resource: file,
    resourceType: "file",
  });

  if (!access) {
    throw new ForbiddenError("You don't have access to this file");
  }

  const isDownload = req.query.action === "download";

  const url = await createGetSignedUrl({
    key: `${file._id}${file.extension}`,
    download: isDownload,
    fileName: file.name,
  });

  return res.status(200).json(
    new ApiResponse(200, "Download URL generated", {
      url,
      name: file.name,
    }),
  );
});

const renameFile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { newFilename } = req.body;

  if (!newFilename || typeof newFilename !== "string" || !newFilename.trim()) {
    throw new ValidationError("Filename is required");
  }

  const file = await File.findOne({
    _id: id,
    isDeleted: false,
    isUploading: false,
  });

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  const access = await getAccess({
    userId: req.user._id,
    resource: file,
    resourceType: "file",
  });

  if (access !== "owner" && access !== "editor") {
    throw new ForbiddenError("You don't have permission to rename this file");
  }

  const renamedFile = await File.findOneAndUpdate(
    { _id: id, isDeleted: false, isUploading: false },
    { $set: { name: newFilename.trim() } },
    { returnDocument: "after", projection: { name: 1, extension: 1 } },
  );

  if (!renamedFile) {
    throw new NotFoundError("File doesn't exist");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "File renamed successfully", renamedFile));
});

const deleteFile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const file = await File.findOne({
    _id: id,
    isDeleted: false,
    isUploading: false,
  });

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  const access = await getAccess({
    userId: req.user._id,
    resource: file,
    resourceType: "file",
  });

  if (access !== "owner") {
    throw new ForbiddenError("You don't have permission to delete this file");
  }

  await mongoose.connection.transaction(async (session) => {
    const updated = await File.findOneAndUpdate(
      { _id: file._id, isDeleted: false, isUploading: false },
      { $set: { isDeleted: true, deletedAt: new Date() } },
      { session, returnDocument: "after" },
    );

    if (!updated) {
      throw new NotFoundError("File doesn't exist");
    }

    await updateParentDirectorySize(file.parentDirId, -file.size, session);
    await updateRootBinSize(req.user.rootDirId, file.size, session);
  });

  return res.status(204).send();
});

const restoreFile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = req.user;
  const cutoff = new Date(Date.now() - THIRTY_DAYS_MS);

  const file = await File.findOne({ _id: id, isDeleted: true });

  if (!file) {
    throw new NotFoundError("File not found in bin");
  }

  if (!file.userId.equals(user._id)) {
    throw new ForbiddenError("You don't have permission to restore this file");
  }

  if (!file.deletedAt || file.deletedAt <= cutoff) {
    throw new BadRequestError("File recovery window (30 days) has expired");
  }

  await mongoose.connection.transaction(async (session) => {
    let targetDir = await Directory.findOne({
      _id: file.parentDirId,
      userId: user._id,
    })
      .select("_id")
      .session(session)
      .lean();

    let destinationDirId = file.parentDirId;

    if (!targetDir) {
      destinationDirId = user.rootDirId;
      targetDir = await Directory.findOne({
        _id: destinationDirId,
        userId: user._id,
      })
        .select("_id")
        .session(session)
        .lean();

      if (!targetDir) {
        throw new NotFoundError("Target restore directory not found");
      }
    }

    const restored = await File.findOneAndUpdate(
      {
        _id: file._id,
        isDeleted: true,
        deletedAt: { $gt: cutoff },
      },
      {
        $set: {
          isDeleted: false,
          deletedAt: null,
          parentDirId: destinationDirId,
        },
      },
      { session, returnDocument: "after" },
    );

    if (!restored) {
      throw new BadRequestError("File could not be restored");
    }

    await updateParentDirectorySize(destinationDirId, file.size, session);
    await updateRootBinSize(user.rootDirId, -file.size, session);
  });

  return res
    .status(200)
    .json(new ApiResponse(200, "File restored successfully"));
});

const permanentDeleteFile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const file = await File.findOne({ _id: id, isDeleted: true });

  if (!file) {
    throw new NotFoundError("File not found in bin");
  }

  if (!file.userId.equals(req.user._id)) {
    throw new ForbiddenError("You don't have permission to delete this file");
  }

  let removed = null;

  await mongoose.connection.transaction(async (session) => {
    removed = await File.findOneAndDelete(
      { _id: file._id, userId: req.user._id, isDeleted: true },
      { session },
    );

    if (!removed) {
      throw new NotFoundError("File not found in bin");
    }

    await deleteShares(removed._id, "file", session);
  });

  await deleteResource(`${removed._id}${removed.extension}`);

  return res.status(204).send();
});

let BATCH_SIZE = 500;

const emptyBin = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  let lastFileId = null;

  while (true) {
    const trashedFiles = await File.find(
      {
        isDeleted: true,
        userId,
        ...(lastFileId && { _id: { $gt: lastFileId } }),
      },
      "_id extension",
    )
      .sort({ _id: 1 })
      .limit(BATCH_SIZE)
      .lean();

    if (trashedFiles.length === 0) break;
    lastFileId = trashedFiles[trashedFiles.length - 1]._id;

    const keyToId = new Map(
      trashedFiles.map(({ _id, extension }) => [`${_id}${extension}`, _id]),
    );

    const s3Result = await deleteResources(
      Array.from(keyToId.keys()).map((Key) => ({ Key })),
    );

    const failedKeys = new Set((s3Result?.Errors || []).map((e) => e.Key));
    if (failedKeys.size > 0) {
      console.error(
        `[EMPTY_BIN] S3 partial failure for user ${userId}:`,
        s3Result.Errors,
      );
    }

    const deletedIds = Array.from(keyToId.entries())
      .filter(([key]) => !failedKeys.has(key))
      .map(([, id]) => id);

    if (deletedIds.length > 0) {
      await mongoose.connection.transaction(async (session) => {
        const toDelete = await File.find(
          { _id: { $in: deletedIds }, userId, isDeleted: true },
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

        await File.deleteMany(
          { _id: { $in: lockedIds }, userId, isDeleted: true },
          { session },
        );

        await updateRootBinSize(req.user.rootDirId, -actualFreedBytes, session);
      });
    }

    if (trashedFiles.length < BATCH_SIZE) break;
  }

  return res.status(204).send();
});

const getBinFile = asyncHandler(async (req, res) => {
  const cutoff = new Date(Date.now() - THIRTY_DAYS_MS);

  const file = await File.findOne({
    _id: req.params.id,
    userId: req.user._id,
    isDeleted: true,
    deletedAt: { $gt: cutoff },
  }).lean();

  if (!file) throw new NotFoundError("File not found in bin");

  const url = await createGetSignedUrl({
    key: `${file._id}${file.extension}`,
    download: req.query.download === "true",
    fileName: file.name,
  });

  return res.status(200).json(
    new ApiResponse(200, "Bin file URL generated", {
      url,
      name: file.name,
      extension: file.extension,
    }),
  );
});

const getBinFiles = asyncHandler(async (req, res) => {
  let { cursor, limit = "20" } = req.query;
  limit = Number.parseInt(limit, 10);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ValidationError("limit must be between 1 and 100");
  }

  const cutoff = new Date(Date.now() - THIRTY_DAYS_MS);
  const filter = {
    isDeleted: true,
    userId: req.user._id,
    deletedAt: { $gt: cutoff },
  };

  if (cursor) {
    const cursorDate = new Date(cursor);
    if (Number.isNaN(cursorDate.getTime())) {
      throw new ValidationError("Invalid cursor");
    }
    filter.deletedAt.$lt = cursorDate;
  }

  const files = await File.find(filter)
    .select("name extension size deletedAt")
    .sort({ deletedAt: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = files.length > limit;
  if (hasMore) files.pop();

  const nextCursor =
    hasMore && files.length > 0
      ? files[files.length - 1].deletedAt.toISOString()
      : null;

  return res.status(200).json(
    new ApiResponse(200, "Bin files retrieved", {
      files,
      pagination: { limit, hasMore, nextCursor },
    }),
  );
});

const moveFile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { targetDirId } = req.body;

  if (!targetDirId || !mongoose.isValidObjectId(targetDirId)) {
    throw new ValidationError("Valid targetDirId is required");
  }

  const file = await File.findOne({
    _id: id,
    isDeleted: false,
    isUploading: false,
  });

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  if (!file.userId.equals(req.user._id)) {
    throw new ForbiddenError("Only the owner can move this file");
  }

  if (file.parentDirId.equals(targetDirId)) {
    return res
      .status(200)
      .json(new ApiResponse(200, "File moved successfully", file));
  }

  const targetDir = await Directory.findOne({
    _id: targetDirId,
    userId: req.user._id,
  })
    .select("_id")
    .lean();

  if (!targetDir) {
    throw new NotFoundError("Target directory doesn't exist");
  }

  let movedFile = null;

  await mongoose.connection.transaction(async (session) => {
    movedFile = await File.findOneAndUpdate(
      {
        _id: file._id,
        parentDirId: file.parentDirId,
        isDeleted: false,
        isUploading: false,
      },
      { $set: { parentDirId: targetDir._id } },
      { session, returnDocument: "after" },
    );

    if (!movedFile) {
      throw new BadRequestError("File could not be moved");
    }

    await updateParentDirectorySize(file.parentDirId, -file.size, session);
    await updateParentDirectorySize(targetDir._id, file.size, session);
  });

  return res
    .status(200)
    .json(new ApiResponse(200, "File moved successfully", movedFile));
});

const uploadInitiate = asyncHandler(async (req, res) => {
  const user = req.user;

  const parsed = uploadInitiateSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid upload request",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const {
    parentDirId: rawParentDirId,
    name: fileName,
    size: fileSize,
    contentType,
  } = parsed.data;

  const parentDirId = rawParentDirId ?? user.rootDirId;

  const [directory, dbUser] = await Promise.all([
    Directory.findById(parentDirId),
    User.findById(user._id).select("maxStorageInBytes").lean(),
  ]);

  if (!directory) {
    throw new NotFoundError("Directory doesn't exist");
  }

  const access = await getAccess({
    userId: user._id,
    resource: directory,
    resourceType: "directory",
  });

  if (access !== "owner") {
    throw new ForbiddenError("Only the owner can upload files");
  }

  if (!dbUser || typeof dbUser.maxStorageInBytes !== "number") {
    throw new NotFoundError("User storage quota not found");
  }

  const extension = path.extname(fileName);
  let file = null;

  await mongoose.connection.transaction(async (session) => {
    file = null;

    const reserved = await reserveStorage({
      directory,
      rootDirId: user.rootDirId,
      maxStorageInBytes: dbUser.maxStorageInBytes,
      fileSize,
      session,
    });

    if (!reserved) {
      throw new ApiError(507, "Not enough storage");
    }

    const created = await File.create(
      [
        {
          extension,
          name: fileName,
          size: fileSize,
          userId: user._id,
          parentDirId: directory._id,
          isUploading: true,
        },
      ],
      { session },
    );

    file = created[0];
  });

  try {
    const uploadSignedUrl = await createSignedUrl({
      key: `${file._id}${extension}`,
      contentType,
      size: fileSize,
    });

    return res.status(200).json(
      new ApiResponse(200, "File uploading", {
        uploadSignedUrl,
        fileId: file._id,
      }),
    );
  } catch (err) {
    await discardUpload(file);
    throw err;
  }
});

const uploadComplete = asyncHandler(async (req, res) => {
  const { fileId } = req.body;

  const file = await File.findById(fileId);

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  if (!file.userId.equals(req.user._id)) {
    throw new ForbiddenError("You didn't initiate this upload");
  }

  if (!file.isUploading) {
    throw new BadRequestError("Upload has already been completed");
  }

  const key = `${file._id}${file.extension}`;
  let metadata;

  try {
    metadata = await getFileMetaData(key);
  } catch (err) {
    if (err.name === "NotFound") {
      await discardUpload(file);

      throw new NotFoundError("File not found in storage");
    }

    throw err;
  }

  if (metadata.ContentLength !== file.size) {
    await discardUpload(file);
    await deleteResource(key);
    throw new BadRequestError("Uploaded file size doesn't match expected size");
  }

  const completed = await File.findOneAndUpdate(
    { _id: file._id, isUploading: true },
    { $set: { isUploading: false } },
    { returnDocument: "after" },
  );

  if (!completed) {
    throw new BadRequestError("Upload has already been completed");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "File uploaded successfully"));
});

const cancelUpload = asyncHandler(async (req, res) => {
  const { fileId } = req.params;

  const file = await File.findById(fileId);

  if (!file) {
    throw new NotFoundError("File doesn't exist");
  }

  if (!file.userId.equals(req.user._id)) {
    throw new ForbiddenError("You didn't initiate this upload");
  }

  const discarded = await discardUpload(file);

  if (!discarded) {
    throw new BadRequestError("Upload is already completed");
  }

  await deleteResource(`${file._id}${file.extension}`);

  return res.status(200).json(new ApiResponse(200, "Upload cancelled"));
});

export {
  serveFile,
  downloadFile,
  renameFile,
  deleteFile,
  getBinFiles,
  restoreFile,
  permanentDeleteFile,
  emptyBin,
  moveFile,
  getBinFile,
  uploadInitiate,
  uploadComplete,
  cancelUpload,
};
