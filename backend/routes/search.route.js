import express from "express";
import { checkAuth } from "../middlewares/auth.middleware.js";
import { validateQuery } from "../middlewares/validation.middleware.js";
import { searchSchema } from "../validators/searchSchema.validation.js";
import { searchResources } from "../controllers/search.controller.js";

const router = express.Router();

router.use(checkAuth);

router.get("/", validateQuery(searchSchema), searchResources);

export default router;