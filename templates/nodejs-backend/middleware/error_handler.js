function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const status = Number.isInteger(error.statusCode) &&
      error.statusCode >= 400 && error.statusCode < 500
    ? error.statusCode
    : 500;

  if (status >= 500) {
    req.log?.error?.({ errorName: error.name }, "Unhandled request error");
  }

  return res.status(status).json({
    error: status >= 500 ? "Internal server error." : error.message,
  });
}

module.exports = errorHandler;
