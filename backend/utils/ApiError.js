class ApiError extends Error {
  constructor(statusCode, message = "Something went wrong") {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    this.success = false;
    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;
