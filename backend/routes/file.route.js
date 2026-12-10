import express from "express";
import {
  deleteFile,
  renameFile,
  downloadFile,
  serveFile,
  uploadInitiate,
  cancelUpload,
  uploadComplete,
  getBinFiles,
  restoreFile,
  permanentDeleteFile,
  emptyBin,
  getBinFile,
  moveFile,
} from "../controllers/file.controller.js";
import { checkAuth } from "../middlewares/auth.middleware.js";
import {
  loadSubscription,
  writeAccess,
} from "../middlewares/subscription.middleware.js";
import validateObjectId from "../middlewares/validObjectId.middleware.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";
import { validateBody } from "../middlewares/validation.middleware.js";
import { moveFileSchema, uploadInitiateSchema } from "../validators/fileSchema.validator.js";

const router = express.Router();

router.use(checkAuth);
router.use(requireCsrf)

router.param("parentDirId", validateObjectId);
router.param("id", validateObjectId);
router.param("fileId", validateObjectId);

router.post("/upload/initiate", loadSubscription, writeAccess,validateBody(uploadInitiateSchema), uploadInitiate);
router.post("/upload/complete", loadSubscription, writeAccess, uploadComplete);
router.delete("/cancel/:fileId", loadSubscription, writeAccess, cancelUpload);

router.get("/bin", getBinFiles);
router.get("/bin/:id", getBinFile);
router.delete("/bin", emptyBin);
router.delete("/bin/:id", permanentDeleteFile);
router.patch("/bin/:id/restore", restoreFile);

router.get("/:id/download", downloadFile);
router.get("/:id", serveFile);
router.route("/:id").patch(renameFile).delete(deleteFile);
router.patch("/:id/move",validateBody(moveFileSchema), moveFile);

export default router;
