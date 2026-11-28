import type { ErrorRequestHandler } from "express";
import { appError } from "../utils/appError";

export const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof appError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Internal server error" });
};