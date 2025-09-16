// utils/errorHandler.js
const handleError = (res, error, customMessage = "Internal server error") => {
  console.error(customMessage, error); // Full error logs in console
  return res.status(500).json({
    message: customMessage,
    error: error.message || "Unknown error", // Send error details in response
  });
};

module.exports = handleError;
