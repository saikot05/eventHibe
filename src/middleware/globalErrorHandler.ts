import { ErrorRequestHandler } from "express";

const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  let statusCode = err.statusCode ?? 500;
  let message = err.message;

  if(err.code === "23505"){
    statusCode = 409;
    message = "Email already registered";
  }

  if (statusCode === 500) {
    console.error(err);
    message = "Internal server error";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });

  res.status(statusCode).json({
    success: false,
    message,
    ...(err.errors && { errors: err.errors }),
});
}

export default globalErrorHandler;