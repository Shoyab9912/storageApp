import express from "express";
import {
  getAllUsers,
  adminLogout,
  changeRole,
  viewDirectories,
  viewFiles,
  restoreUser,
} from "../controllers/admin.controller.js";
import {
  checkAuth,
  checkRole,
} from "../middlewares/auth.middleware.js";


import { ROLES } from "../constants/roles.js";
const router = express.Router();


router.use(checkAuth);

router.get("/users", checkRole(ROLES.ADMIN, ROLES.OWNER), getAllUsers);
router.get("/users/:userId/files", checkRole(ROLES.ADMIN, ROLES.OWNER), viewFiles);
router.get("/users/:userId/directories", checkRole(ROLES.ADMIN, ROLES.OWNER), viewDirectories);

router.post("/users/:userId/logout", checkRole(ROLES.ADMIN, ROLES.OWNER), adminLogout);
router.patch("/users/:userId/restore", checkRole(ROLES.ADMIN, ROLES.OWNER), restoreUser);

router.patch("/users/:userId/role", checkRole(ROLES.OWNER), changeRole);

export default router;