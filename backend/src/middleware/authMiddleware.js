import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';

function unauthorized(response) {
  response.status(401).json({
    success: false,
    message: 'Authentication required.',
  });
}

export async function authenticate(request, response, next) {
  const authorization = request.get('authorization');
  const match =
    typeof authorization === 'string'
      ? authorization.match(/^Bearer\s+(\S+)$/i)
      : null;

  if (!match) {
    unauthorized(response);
    return;
  }

  let payload;
  try {
    payload = jwt.verify(match[1], env.jwtSecret);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      unauthorized(response);
      return;
    }
    next(error);
    return;
  }

  const userId =
    typeof payload === 'object' && payload !== null ? payload.sub : undefined;
  if (typeof userId !== 'string' || !mongoose.Types.ObjectId.isValid(userId)) {
    unauthorized(response);
    return;
  }

  try {
    const user = await User.findById(userId).select('_id');
    if (!user) {
      unauthorized(response);
      return;
    }

    request.user = { id: user._id.toString() };
    next();
  } catch (error) {
    next(error);
  }
}
