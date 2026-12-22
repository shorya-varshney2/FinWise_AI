import { isDatabaseConnected } from '../config/db.js';

export function getHealth(_request, response) {
  response.status(200).json({
    success: true,
    message: 'FinWise AI Backend is running',
    timestamp: new Date().toISOString(),
  });
}

export function getDatabaseHealth(_request, response) {
  if (!isDatabaseConnected()) {
    response.status(503).json({
      success: false,
      message: 'MongoDB is not connected',
    });
    return;
  }

  response.status(200).json({
    success: true,
    message: 'MongoDB connected successfully',
  });
}
