export function errorHandler(error, _request, response, _next) {
  if (error.type === 'entity.parse.failed') {
    response.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
    return;
  }

  if (error.type === 'entity.too.large') {
    response.status(413).json({
      success: false,
      message: 'Request body exceeds the 1 MB limit.',
    });
    return;
  }

  const statusCode = Number(error.status || error.statusCode) || 500;
  if (statusCode >= 500) {
    console.error(error);
  }

  response.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? 'Internal server error.'
        : error.message || 'Request failed.',
  });
}
