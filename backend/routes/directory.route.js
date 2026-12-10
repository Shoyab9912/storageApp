import express from "express";
import { checkAuth } from "../middlewares/auth.middleware.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";
import {
  loadSubscription,
  writeAccess,
} from "../middlewares/subscription.middleware.js";
import validateObjectId from "../middlewares/validObjectId.middleware.js";
import {
  createDirectory,
  deleteDirRecursively,
  getChildDirectories,
  getDirectory,
  getDirectoryFiles,
  updateDirectoryName,
} from "../controllers/directory.controller.js";

const router = express.Router();

router.use(checkAuth);
router.use(requireCsrf);

router.param("id", validateObjectId);
router.param("parentDirId", validateObjectId);
router.param("dirId", validateObjectId);

router.get("/:id/files", getDirectoryFiles);
router.get("/:id/directories", getChildDirectories);
router.get("/{:id}", getDirectory);

router.post("/{:parentDirId}", loadSubscription, writeAccess, createDirectory);
router.patch("/:dirId", updateDirectoryName);
router.delete("/:id", deleteDirRecursively);

export default router;