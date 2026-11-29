import { ValidationError } from "../utils/errors.js";

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const primaryMessage = result.error.issues[0]?.message || "Validation failed";
    throw new ValidationError(primaryMessage, result.error.flatten().fieldErrors);
  }

  req.body = result.data;
  next();
};


export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query ?? {});

  if (!result.success) {
    const primaryMessage =
      result.error.issues[0]?.message || "Invalid query parameters";
    throw new ValidationError(
      primaryMessage,
      z.flattenError(result.error).fieldErrors
    );
  }
  req.validatedQuery = result.data;
  next();
};