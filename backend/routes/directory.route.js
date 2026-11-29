import express from "express";

import validateObjectId from "../middlewares/validObjectId.middleware.js";
import {checkAuth} from "../middlewares/auth.middleware.js";
import {
  loadSubscription,
  writeAccess,
} from "../middlewares/subscription.middleware.js";

import {
  createDirectory,
  deleteDirRecursively,
  getDirectory,
  getDirectoryFiles,
  getChildDirectories,
  updateDirectoryName,
  getBreadCrumb,
} from "../controllers/directory.controller.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

const router = express.Router();

router.use(checkAuth);
router.use(requireCsrf)

router.param("id", validateObjectId);
router.param("parentDirId", validateObjectId);
router.param("dirId", validateObjectId);

router.get("/:id/files", getDirectoryFiles);

router.get("/:id/directories", getChildDirectories);

router.get("/:id/breadCrumb", getBreadCrumb);

router.get("/{:id}", getDirectory);

router.post(
  "/{:parentDirId}",
  loadSubscription,
  writeAccess,
  createDirectory,
);

router.patch("/:dirId", updateDirectoryName);

router.delete("/:id", deleteDirRecursively);

export default router;