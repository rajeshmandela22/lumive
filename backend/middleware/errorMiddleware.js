export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

export function handleError(error, res) {
  if (!(error instanceof HttpError)) console.error(error);
  if (res.destroyed) return;
  if (res.headersSent) {
    res.destroy();
    return;
  }

  if (error instanceof HttpError) {
    sendJson(res, error.status, { error: error.message });
  } else {
    sendJson(res, 500, { error: 'The server could not complete this request. Try again.' });
  }
}
