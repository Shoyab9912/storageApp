import express from "express";
import {
  getNameAndEmail,
  softDeleteUser,
} from "../controllers/user.controller.js";
import validateObjectId from "../middlewares/validObjectId.middleware.js";
import { checkAuth } from "../middlewares/auth.middleware.js";
import { requireCsrf } from "../middlewares/csrf.middleware.js";


const router = express.Router();

router.use(checkAuth);

router.get("/me", getNameAndEmail);

router.param("userId", validateObjectId);
router.delete("/:userId",requireCsrf, softDeleteUser);

export default router;