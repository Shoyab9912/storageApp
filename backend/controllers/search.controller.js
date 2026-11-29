import File from "../models/file.model.js";
import Directory from "../models/directory.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const searchResources = asyncHandler(async (req, res) => {
  const { q, type, extension, limit } = req.validatedQuery;
  const userId = req.user._id;
  const nameRegex = new RegExp(escapeRegex(q), "i");

  const [directories, files] = await Promise.all([
    type === "file"
      ? []
      : Directory.find(
          {
            userId,
            parentDirId: { $ne: null }, 
            name: nameRegex,
          },
          "name parentDirId size createdAt updatedAt"
        )
          .sort({ updatedAt: -1 })
          .limit(limit)
          .lean(),

    type === "directory"
      ? []
      : File.find(
          {
            userId,
            isDeleted: false,
            isUploading: false,
            name: nameRegex,
            ...(extension && { extension }),
          },
          "name extension size parentDirId createdAt updatedAt"
        )
          .sort({ updatedAt: -1 })
          .limit(limit)
          .lean(),
  ]);

  return res.status(200).json(
    new ApiResponse(200, "Search results fetched", {
      query: q,
      directories,
      files,
    })
  );
});

export { searchResources };