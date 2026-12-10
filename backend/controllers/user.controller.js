import Directory from "../models/directory.model.js";
import User from "../models/user.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { NotFoundError } from "../utils/errors.js";

import { destroyAllSessions } from "../utils/session.js";
import Subscription from "../models/subscription.model.js";
import { enqueueCancelSubscription } from "../queues/billing.queue.js";
import { clearAuthCookies } from "../utils/cookies.js";

const getNameAndEmail = asyncHandler(async (req, res) => {
  const { _id, rootDirId } = req.user;

  const [user, rootDir] = await Promise.all([
    User.findOne({ _id, isDeleted: { $ne: true } })
      .select("name email picture role maxStorageInBytes")
      .lean(),
    Directory.findById(rootDirId, "size binSize").lean(),
  ]);

  if (!user) {
    await destroyAllSessions(_id);
    clearAuthCookies(res);
    return res.status(401).json(new ApiResponse(401, "Account not available"));
  }

  const activeStorageInBytes = rootDir?.size ?? 0;
  const binStorageInBytes = rootDir?.binSize ?? 0;

  return res.status(200).json(
    new ApiResponse(200, "User fetched", {
      id: _id,
      name: user.name,
      email: user.email,
      profile: user.picture,
      role: user.role,
      maxStorageInBytes: user.maxStorageInBytes,
      usedStorageInBytes: activeStorageInBytes + binStorageInBytes,
      binStorageInBytes,
      rootDirId,
    }),
  );
});

const CANCELLABLE_STATUSES = [
  "created",
  "authenticated",
  "active",
  "pending",
  "paused",
  "halted",
];



const softDeleteUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const currentUserId = String(req.user?._id);

  if (!currentUserId || currentUserId !== String(userId)) {
    throw new ForbiddenError("You can only delete your own account.");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      isDeleted: true,
      deletedAt: new Date(),
    },
    {
      returnDocument: "after",
    },
  );

  if (!user) {
    throw new NotFoundError("User not found");
  }

  await destroyAllSessions(userId);
  const sub = await Subscription.findOne({
    userId,
    status: { $in: CANCELLABLE_STATUSES },
    subscriptionId: { $ne: null },
  }).lean();

  if (sub) {
    await enqueueCancelSubscription({
      userId: user._id.toString(),
      subscriptionId: sub.subscriptionId,
    });
  }

  clearAuthCookies(res);
  return res
    .status(200)
    .json(new ApiResponse(200, "User scheduled for deletion after 30 days"));
});

export { getNameAndEmail, softDeleteUser };
