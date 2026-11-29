import * as z from "zod";

export const searchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, "Search query is required")
    .max(100, "Search query must not exceed 100 characters"),

  type: z
    .enum(["all", "file", "directory"], {
      error: "type must be 'all', 'file', or 'directory'",
    })
    .default("all"),

  extension: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^\.[a-z0-9]+$/, "Extension must start with a dot (e.g., .pdf)")
    .optional(),

  limit: z.coerce
    .number({ error: "limit must be a valid number" })
    .int("limit must be an integer")
    .min(1, "limit must be at least 1")
    .max(50, "limit must not exceed 50")
    .default(20),
});