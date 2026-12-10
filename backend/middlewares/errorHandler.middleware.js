import { env } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
  const safePath = req.originalUrl.split("?")[0];
  console.error({
    method: req.method,
    path: safePath,
    statusCode: err.statusCode ?? 500,
    name: err.name,
  });

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];

    return res.status(409).json({
      status: "error",
      message: `${field} already exists`,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      status: "error",
      message: "Invalid ID",
    });
  }

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: "error",
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
  }

  return res.status(500).json({
    status: "error",
    message: "Internal Server Error",
    ...(env.NODE_ENV !== "production" && {
      error: err.message,
      stack: err.stack,
    }),
  });
};
