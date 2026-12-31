const errorHandler = (error, req, res, next) => {
  console.error("API Error:", error.message);

  if (res.headersSent) return next(error);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Please check the submitted information.",
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid resource identifier.",
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record with this information already exists.",
    });
  }

  if (error.name === "MulterError") {
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      success: false,
      message: error.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file is too large. Maximum size is 5MB."
        : "The uploaded file could not be processed.",
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
  }

  const status = Number(error.statusCode || error.status || 500);
  const safeStatus = status >= 400 && status < 600 ? status : 500;

  return res.status(safeStatus).json({
    success: false,
    message: safeStatus >= 500
      ? "Something went wrong. Please try again later."
      : (error.message || "Request could not be completed."),
  });
};

export default errorHandler;
