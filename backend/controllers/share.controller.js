import { env } from "../config/env.js";
import crypto from "node:crypto";
import mongoose from "mongoose";
import File from "../models/file.model.js";
import Directory from "../models/directory.model.js";
import Share from "../models/share.model.js";
import User from "../models/user.model.js";

import asyncHandler from "../utils/asyncHandler.js";
import {
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../utils/errors.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { createGetSignedUrl } from "../services/s3.service.js";

import { getLinkAccess, loadResourceAsOwner } from "../utils/access.js";


const validateObjectId = (id, paramName = "ID") => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ValidationError(`Invalid ${paramName}`);
  }
};

const shareViaEmail = asyncHandler(async (req, res) => {
  const { email, permission } = req.body;

  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can share this resource",
  );

  const user = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
  });

  if (!user) throw new NotFoundError("User not found");

  if (user._id.equals(resource.userId)) {
    throw new BadRequestError("Cannot share with yourself");
  }

  const share = await Share.findOneAndUpdate(
    {
      resourceId: resource._id,
      resourceType,
      shareType: "email",
      userId: user._id,
    },
    {
      $set: {
        ownerId: resource.userId,
        permission,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  );

  return res
    .status(201)
    .json(new ApiResponse(201, "Resource shared successfully", share));
});

const updatePermission = asyncHandler(async (req, res) => {
  const { permission } = req.body;

  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can update permissions",
  );

  const share = await Share.findOneAndUpdate(
    {
      resourceId: resource._id,
      resourceType,
      shareType: "email",
      userId: req.params.userId,
    },
    { $set: { permission } },
    { returnDocument: "after", runValidators: true },
  );

  if (!share) throw new NotFoundError("User does not have access");

  return res
    .status(200)
    .json(new ApiResponse(200, "Permission updated successfully", share));
});

const revokeAccessViaEmail = asyncHandler(async (req, res) => {
  
  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can revoke access",
  );

  const result = await Share.deleteOne({
    resourceId: resource._id,
    resourceType,
    shareType: "email",
    userId: req.params.userId,
  });

  if (result.deletedCount === 0)
    throw new NotFoundError("User does not have access");

  return res
    .status(200)
    .json(new ApiResponse(200, "Access revoked successfully"));
});

const getAllSharedUsers = asyncHandler(async (req, res) => {
  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can view shared users",
  );

  const shares = await Share.find({
    resourceId: resource._id,
    resourceType,
    shareType: "email",
  })
    .populate("userId", "name email picture")
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, "Shared users fetched successfully", shares));
});

const createShareLink = asyncHandler(async (req, res) => {
  const { expiresIn } = req.body;

  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can create a share link",
  );

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + expiresIn * 24 * 60 * 60 * 1000);

  await Share.findOneAndUpdate(
    { resourceId: resource._id, resourceType, shareType: "link" },
    {
      $set: {
        ownerId: resource.userId,
        userId: null,
        token,
        permission: "viewer",
        expiresAt,
      },
    },
    { upsert: true, runValidators: true },
  );

  return res.status(201).json(
    new ApiResponse(201, "Share link created successfully", {
      link: `${env.CLIENT_URL}/shares/${token}`,
      expiresAt,
    }),
  );
});

const revokeShareLink = asyncHandler(async (req, res) => {
  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can revoke the share link",
  );

  const result = await Share.deleteOne({
    resourceId: resource._id,
    resourceType,
    shareType: "link",
  });

  if (result.deletedCount === 0) throw new NotFoundError("No share link found");

  return res
    .status(200)
    .json(new ApiResponse(200, "Share link revoked successfully"));
});

const getShareLink = asyncHandler(async (req, res) => {
  const { resource, resourceType } = await loadResourceAsOwner(
    req,
    "Only the owner can view the share link",
  );

  const share = await Share.findOne({
    resourceId: resource._id,
    resourceType,
    shareType: "link",
  }).lean();

  if (!share) {
    throw new NotFoundError("No active share link found for this resource");
  }

  if (share.expiresAt && share.expiresAt <= new Date()) {
    throw new NotFoundError("Share link has expired");
  }

  return res.status(200).json(
    new ApiResponse(200, "Share link retrieved successfully", {
      link: `${env.CLIENT_URL}/shares/${share.token}`,
      permission: share.permission,
      expiresAt: share.expiresAt,
    }),
  );
});

const accessViaLink = asyncHandler(async (req, res) => {
  const share = await getLinkAccess(req.params.token);
  if (!share) throw new UnauthorizedError("Invalid or expired share link");

  if (share.resourceType === "file") {
    const file = await File.findOne({
      _id: share.resourceId,
      isDeleted: false,
      isUploading: false,
    }).lean();
    if (!file) throw new NotFoundError("File no longer exists");

    const isDownload = req.query.action === "download";
    const url = await createGetSignedUrl({
      key: `${file._id.toString()}${file.extension}`,
      download: isDownload,
      fileName: file.name,
    });

    return res.status(200).json(
      new ApiResponse(200, "File fetched", {
        resourceType: "file",
        file,
        url,
        permission: share.permission,
      }),
    );
  }

  const directory = await Directory.findById(share.resourceId).lean();
  if (!directory) throw new NotFoundError("Directory no longer exists");

  let { cursor, limit = "20" } = req.query;
  limit = Number.parseInt(limit, 10);

  if (!Number.isInteger(limit) || limit < 1) {
    throw new ValidationError("limit must be a positive integer");
  }
  limit = Math.min(limit, 100);

  const filter = {
    parentDirId: directory._id,
    isDeleted: false,
    isUploading: false,
  };

  if (cursor) {
    validateObjectId(cursor, "cursor");
    filter._id = { $gt: new mongoose.Types.ObjectId(cursor) };
  }

  const files = await File.find(filter)
    .sort({ _id: 1 })
    .limit(limit + 1)
    .lean();

  const hasMore = files.length > limit;
  if (hasMore) files.pop();

  const nextCursor = hasMore ? files[files.length - 1]._id.toString() : null;

  const directories = cursor
    ? []
    : await Directory.find({ parentDirId: directory._id }).lean();

  return res.status(200).json(
    new ApiResponse(200, "Directory fetched", {
      directory,
      directories,
      files,
      permission: share.permission,
      pagination: { limit, nextCursor, hasMore },
    }),
  );
});

const accessNestedFileViaLink = asyncHandler(async (req, res) => {
  const { token, fileId } = req.params;
 
  const share = await getLinkAccess(token);
  if (!share || share.resourceType !== "directory") {
    throw new UnauthorizedError("Invalid or expired share link");
  }

  const file = await File.findOne({
    _id: fileId,
    isDeleted: false,
    isUploading: false,
  }).lean();

  if (!file) throw new NotFoundError("File not found");

  const isDirectChild = file.parentDirId.equals(share.resourceId);
  let isInsideSharedFolder = isDirectChild;

  if (!isInsideSharedFolder) {
    const parentDir = await Directory.findById(file.parentDirId, {
      path: 1,
    }).lean();
    isInsideSharedFolder = parentDir?.path?.some((id) =>
      id.equals(share.resourceId),
    );
  }

  if (!isInsideSharedFolder) {
    throw new NotFoundError("File not found");
  }

  const isDownload = req.query.action === "download";
  const url = await createGetSignedUrl({
    key: `${file._id.toString()}${file.extension}`,
    download: isDownload,
    fileName: file.name,
  });

  return res.status(200).json(
    new ApiResponse(200, "File fetched", {
      file,
      url,
      permission: share.permission,
    }),
  );
});

const accessNestedDirectoryViaLink = asyncHandler(async (req, res) => {
  const { token, dirId } = req.params;
  
  const share = await getLinkAccess(token);
  if (!share || share.resourceType !== "directory") {
    throw new UnauthorizedError("Invalid or expired share link");
  }

  const directory = await Directory.findById(dirId).lean();
  if (!directory) throw new NotFoundError("Directory not found");

  const isInsideSharedFolder = directory.path?.some((id) =>
    id.equals(share.resourceId),
  );

  if (!isInsideSharedFolder) {
    throw new NotFoundError("Directory not found");
  }

  let { cursor, limit = "20" } = req.query;
  limit = Number.parseInt(limit, 10);

  if (!Number.isInteger(limit) || limit < 1) {
    throw new ValidationError("limit must be a positive integer");
  }
  limit = Math.min(limit, 100);

  const filter = {
    parentDirId: directory._id,
    isDeleted: false,
    isUploading: false,
  };

  if (cursor) {
    validateObjectId(cursor, "cursor");
    filter._id = { $gt: new mongoose.Types.ObjectId(cursor) };
  }

  const files = await File.find(filter)
    .sort({ _id: 1 })
    .limit(limit + 1)
    .lean();

  const hasMore = files.length > limit;
  if (hasMore) files.pop();

  const nextCursor = hasMore ? files[files.length - 1]._id.toString() : null;

  const directories = cursor
    ? []
    : await Directory.find({ parentDirId: directory._id }).lean();

  return res.status(200).json(
    new ApiResponse(200, "Directory fetched", {
      directory,
      directories,
      files,
      permission: share.permission,
      pagination: { limit, nextCursor, hasMore },
    }),
  );
});

const getSharedWithMe = asyncHandler(async (req, res) => {
  let { cursor, limit = "20" } = req.query;
  limit = Number.parseInt(limit, 10);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ValidationError("limit must be between 1 and 100");
  }

  const matchStage = {
    userId: new mongoose.Types.ObjectId(req.user._id),
    shareType: "email",
  };

  if (cursor) {
    validateObjectId(cursor, "cursor");
    matchStage._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  }

  const items = await Share.aggregate([
    { $match: matchStage },
    { $sort: { _id: -1 } },
    {
      $lookup: {
        from: "users",
        localField: "ownerId",
        foreignField: "_id",
        pipeline: [{ $project: { name: 1, email: 1, picture: 1 } }],
        as: "owner",
      },
    },
    {
      $lookup: {
        from: "files",
        localField: "resourceId",
        foreignField: "_id",
        pipeline: [{ $match: { isDeleted: false, isUploading: false } }],
        as: "file",
      },
    },
    {
      $lookup: {
        from: "directories",
        localField: "resourceId",
        foreignField: "_id",
        as: "directory",
      },
    },
    {
      $addFields: {
        owner: { $arrayElemAt: ["$owner", 0] },
        resource: {
          $cond: [
            { $eq: ["$resourceType", "file"] },
            { $arrayElemAt: ["$file", 0] },
            { $arrayElemAt: ["$directory", 0] },
          ],
        },
      },
    },
    { $match: { resource: { $ne: null } } },
    { $limit: limit + 1 },
    {
      $project: {
        _id: 0,
        shareId: "$_id",
        resourceType: 1,
        permission: 1,
        owner: 1,
        sharedAt: "$createdAt",
        resource: 1,
      },
    },
  ]);

  const hasMore = items.length > limit;
  if (hasMore) items.pop();

  const nextCursor =
    hasMore && items.length > 0
      ? items[items.length - 1].shareId.toString()
      : null;

  return res.status(200).json(
    new ApiResponse(200, "Shared resources fetched successfully", {
      items,
      pagination: {
        limit,
        hasMore,
        nextCursor,
      },
    }),
  );
});

export {
  shareViaEmail,
  revokeAccessViaEmail,
  updatePermission,
  getAllSharedUsers,
  createShareLink,
  revokeShareLink,
  accessViaLink,
  accessNestedFileViaLink,
  accessNestedDirectoryViaLink,
  getSharedWithMe,
  getShareLink,
};