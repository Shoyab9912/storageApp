import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {
  NotFoundError,
  BadRequestError,
  ForbiddenError,
} from "../utils/errors.js";
import User from "../models/user.model.js";
import File from "../models/file.model.js";
import Directory from "../models/directory.model.js";;
import { userKey } from "../utils/session.js";
import redis from "../config/redis.js";
import { destroyAllSessions } from "../utils/session.js";
import { ROLES } from "../constants/roles.js";


const adminLogout = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (req.user._id.toString() === userId) {
    throw new ForbiddenError("Use the standard logout endpoint to sign out yourself");
  }

  const target = await User.findById(userId, "role isDeleted").lean();
  if (!target || target.isDeleted) {
    throw new NotFoundError("User not found");
  }

  if (target.role === ROLES.OWNER) {
    throw new ForbiddenError("You cannot log out the owner");
  }

  if (req.user.role === ROLES.ADMIN && target.role === ROLES.ADMIN) {
    throw new ForbiddenError("Admins cannot log out other admins");
  }

  await destroyAllSessions(userId);

  return res.sendStatus(204);
});

const RESTORE_WINDOW_MS = 29 * 24 * 60 * 60 * 1000;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAllUsers = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const status =
    typeof req.query.status === "string" ? req.query.status : "all";

  const cutoff = new Date(Date.now() - RESTORE_WINDOW_MS);
  const filter = {};

  if (status === "active") {
    filter.isDeleted = { $ne: true };
  } else if (status === "deleted") {
    filter.isDeleted = true;
  }

  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const sortOrder =
    status === "deleted"
      ? { deletedAt: -1, _id: -1 }
      : { createdAt: -1, _id: -1 };

  const users = await User.find(
    filter,
    "name email picture role isDeleted deletedAt",
  )
    .sort(sortOrder)
    .skip((page - 1) * limit)
    .limit(limit + 1)
    .lean();

  const hasMore = users.length > limit;
  if (hasMore) users.pop();

  let counts = [];
  if (users.length) {
    try {
      const now = Date.now();
      const pipeline = redis.pipeline();
      users.forEach((u) => pipeline.zcount(userKey(u._id), now, "+inf"));
      counts = await pipeline.exec();
    } catch (error) {
      console.error("Redis pipeline failed:", error);
    }
  }

  const usersWithStatus = users.map((u, i) => {
    const [err, count] = counts[i] ?? [true, 0];
    if (err) console.error(`Session count failed for ${u._id}:`, err);
    const isDeleted = Boolean(u.isDeleted);
    const canRestore =
      isDeleted && Boolean(u.deletedAt && new Date(u.deletedAt) > cutoff);

    return {
      id: u._id,
      name: u.name,
      email: u.email,
      picture: u.picture,
      role: u.role,
      isDeleted,
      deletedAt: u.deletedAt ?? null,
      canRestore,
      isLoggedIn: !err && count > 0,
    };
  });

  return res.status(200).json(
    new ApiResponse(200, "Users fetched", {
      users: usersWithStatus,
      page,
      limit,
      hasMore,
    }),
  );
});



const changeRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  if (![ROLES.ADMIN, ROLES.USER].includes(role)) throw new BadRequestError("Invalid role");
  if (req.user._id.toString() === userId) {
    throw new ForbiddenError("You cannot change your own role");
  }

  const updated = await User.findOneAndUpdate(
    { _id: userId, isDeleted: { $ne: true }, role: { $nin: [ROLES.OWNER, role] } },
    { role },
    { select: "_id" },
  );

  if (!updated) {
    const target = await User.findById(userId, "role isDeleted").lean();
    if (!target || target.isDeleted) throw new NotFoundError("User not found");
    if (target.role === role) throw new BadRequestError("User already has this role");
    throw new ForbiddenError("You cannot modify this user");
  }

  await destroyAllSessions(userId);
  return res.status(200).json(new ApiResponse(200, "User role updated successfully"));
});


const viewFiles = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

  const files = await File.find(
    { userId },
    "name extension size parentDirId createdAt",
  )
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, "User files fetched", { files, page, limit }));
});

const viewDirectories = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

  const directories = await Directory.find(
    { userId },
    "name parentDirId size createdAt",
  )
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return res
    .status(200)
    .json(
      new ApiResponse(200, "User directories fetched", {
        directories,
        page,
        limit,
      }),
    );
});


const restoreUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  

  const restored = await User.findOneAndUpdate(
    {
      _id: userId,
      isDeleted: true,
      deletedAt: { $gt: new Date(Date.now() - RESTORE_WINDOW_MS) },
    },
    { isDeleted: false, deletedAt: null },
    { select: "_id" },
  );

  if (!restored) {
    throw new NotFoundError(
      "No restorable user found (not deleted, or past the restore window)",
    );
  }

  return res.status(200).json(new ApiResponse(200, "User restored"));
});


export {
  getAllUsers,
  adminLogout,
  changeRole,
  viewFiles,
  viewDirectories,
  restoreUser,
};
