export function notFound(_request, _response, next) {
  const error = new Error('API route not found.');
  error.status = 404;
  next(error);
}
