export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message || "File upload error" });
  }
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") || "Validation error" });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${err.path || "identifier"}` });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({ message: `Duplicate value for ${field}` });
  }

  res.status(err.statusCode || 500).json({
    message: err.message || "Internal server error"
  });
};