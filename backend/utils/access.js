import Directory from "../models/directory.model.js";
import File from "../models/file.model.js";
import Share from "../models/share.model.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "./errors.js";

export async function getResourceByType(resourceType, resourceId) {
  if (!["file", "directory"].includes(resourceType)) {
    throw new BadRequestError("Invalid resource type");
  }

  const Model = resourceType === "file" ? File : Directory;
  const query =
    resourceType === "file"
      ? { _id: resourceId, isDeleted: false, isUploading: false }
      : { _id: resourceId };

  const resource = await Model.findOne(query);

  if (!resource) throw new NotFoundError("Resource not found");

  return { Model, resource };
}

export async function getAccess({ userId, resource, resourceType }) {
  if (!userId) return null;
  if (resource.userId.equals(userId)) return "owner";

  let ancestorIds = [];

  if (resourceType === "directory") {
    ancestorIds = (resource.path ?? []).filter(
      (id) => !id.equals(resource._id),
    );
  } else if (resource.parentDirId) {
    const parent = await Directory.findById(resource.parentDirId, {
      path: 1,
    }).lean();
    ancestorIds = parent?.path ?? [];
  }

  let query;

  if (resourceType === "directory") {
     query = {
      resourceId: { $in: [...ancestorIds, resource._id] },
      resourceType: "directory",
      shareType: "email",
      userId,
    };
  } else if (ancestorIds.length === 0) {
    query = {
      resourceId: resource._id,
      resourceType: "file",
      shareType: "email",
      userId,
    };
  } else {
     query = {
      shareType: "email",
      userId,
      $or: [
        { resourceId: resource._id, resourceType: "file" },
        { resourceId: { $in: ancestorIds }, resourceType: "directory" },
      ],
    };
  }

  const shares = await Share.find(query, {
    resourceId: 1,
    resourceType: 1,
    permission: 1,
  }).lean();

  if (shares.length === 0) return null;

  const direct = shares.find(
    (s) => s.resourceType === resourceType && s.resourceId.equals(resource._id),
  );
  if (direct) return direct.permission;

  const permissionByFolderId = new Map(
    shares.map((s) => [s.resourceId.toString(), s.permission]),
  );

  for (let i = ancestorIds.length - 1; i >= 0; i--) {
    const permission = permissionByFolderId.get(ancestorIds[i].toString());
    if (permission) return permission;
  }

  return null;
}

 
export async function getLinkAccess(token) {
  if (typeof token !== "string" || !token.trim()) return null;

  if (!/^[a-f0-9]{64}$/i.test(token.trim())) {
    throw new BadRequestError("Invalid share token format");
  }

  const share = await Share.findOne({
    token: token.trim(),
    shareType: "link",
  }).lean();

  if (!share) return null;
  if (share.expiresAt && share.expiresAt <= new Date()) return null;

  return share;
}

export async function loadResourceAsOwner(req, deniedMessage) {
  const { resourceType, resourceId } = req.params;
  const { resource } = await getResourceByType(resourceType, resourceId);

  if (!resource.userId.equals(req.user._id)) {
    throw new ForbiddenError(deniedMessage);
  }

  return { resource, resourceType };
}
