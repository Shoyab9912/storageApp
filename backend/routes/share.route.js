import express from "express";
import { checkAuth } from "../middlewares/auth.middleware.js";
import validateObjectId from "../middlewares/validObjectId.middleware.js";
import { validateBody } from "../middlewares/validation.middleware.js";
import {
  shareSchema,
  updatePermissionSchema,
  createLinkSchema,
} from "../validators/shareSchema.validator.js";
import {
  getAllSharedUsers,
  revokeAccessViaEmail,
  shareViaEmail,
  updatePermission,
  createShareLink,
  revokeShareLink,
  getShareLink,
  accessViaLink,
  accessNestedFileViaLink,
  accessNestedDirectoryViaLink,
  getSharedWithMe,
} from "../controllers/share.controller.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";

const router = express.Router();

router.param("fileId", validateObjectId);
router.param("dirId", validateObjectId);
router.param("resourceId", validateObjectId);
router.param("userId", validateObjectId);

router.get("/shared-with-me", checkAuth, getSharedWithMe);
router.get("/:token", accessViaLink);
router.get("/:token/files/:fileId", accessNestedFileViaLink);
router.get("/:token/directories/:dirId", accessNestedDirectoryViaLink);

router.use(checkAuth);
router.use(requireCsrf)

router
  .route("/:resourceType/:resourceId")
  .post(validateBody(shareSchema), shareViaEmail)
  .get(getAllSharedUsers);

router
  .route("/:resourceType/:resourceId/link")
  .post(validateBody(createLinkSchema), createShareLink)
  .get(getShareLink)
  .delete(revokeShareLink);

router
  .route("/:resourceType/:resourceId/:userId")
  .delete(revokeAccessViaEmail)
  .patch(validateBody(updatePermissionSchema), updatePermission);

export default router;