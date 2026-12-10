import * as z from "zod";

export const sharePermissionSchema = z.enum(["viewer", "editor"], {
  message: "Permission must be either 'viewer' or 'editor'",
});

export const shareInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address")),
  permission: sharePermissionSchema,
});

export const updateSharePermissionSchema = z.object({
  permission: sharePermissionSchema,
});

export const createShareLinkSchema = z.object({
  expiresIn: z.number().int().min(1).max(30).default(7),
});

export type ShareInviteFormValues = z.infer<typeof shareInviteSchema>;
export type UpdateSharePermissionValues = z.infer<
  typeof updateSharePermissionSchema
>;
export type CreateShareLinkValues = z.infer<typeof createShareLinkSchema>;