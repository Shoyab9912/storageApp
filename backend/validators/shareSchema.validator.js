import * as z from "zod";


export const shareSchema = z.object({
    email: z.email("Invalid email address"),
    permission: z.enum(["viewer", "editor"], { message: "Permission must be either 'viewer' or 'editor'" }),
})


export const updatePermissionSchema = z.object({
  permission: z.enum(["viewer", "editor"], { message: "Permission must be either 'viewer' or 'editor'" }),
});


export const createLinkSchema = z.object({
  expiresIn: z.number().int().min(1).max(30).default(7),
});