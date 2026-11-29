import { z } from "zod";
import mongoose from "mongoose";

const MAX_SINGLE_PUT_BYTES = 5 * 1024 * 1024 * 1024; 

const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

export const uploadInitiateSchema = z.object({
  parentDirId: objectIdSchema.optional(),
  name: z
    .string()
    .trim()
    .min(1, "File name cannot be empty")
    .max(255, "File name is too long")
    .default("uploaded_file"),
  size: z
    .number({ message: "File size must be a number" })
    .int("File size must be an integer")
    .positive("File size must be greater than 0")
    .max(MAX_SINGLE_PUT_BYTES, "File too large. Maximum file size is 5 GB"),
  contentType: z
    .string()
    .trim()
    .min(1, "contentType is required")
    .default("application/octet-stream"),
});

export const moveFileSchema = z.object({
  targetDirId: objectIdSchema,
});