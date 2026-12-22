import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordHasLetterAndNumber = /(?=.*[A-Za-z])(?=.*\d)/;

function safeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    currency: user.currency,
    dateFormat: user.dateFormat,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createToken(userId) {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function register(request, response, next) {
  const { name, email: submittedEmail, password } = request.body ?? {};

  if (
    typeof name !== 'string' ||
    typeof submittedEmail !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !submittedEmail.trim() ||
    !password
  ) {
    response.status(400).json({
      success: false,
      message: 'Name, email, and password are required.',
    });
    return;
  }

  const normalizedName = name.trim();
  const email = submittedEmail.trim().toLowerCase();
  if (
    normalizedName.length > 100 ||
    email.length > 254 ||
    !emailPattern.test(email)
  ) {
    response.status(400).json({
      success: false,
      message: 'Please provide a valid name and email address.',
    });
    return;
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72 ||
    !passwordHasLetterAndNumber.test(password)
  ) {
    response.status(400).json({
      success: false,
      message: 'Password must be at least 8 characters and contain a letter and a number.',
    });
    return;
  }

  try {
    const existingUser = await User.findOne({ email }).select('_id').lean();
    if (existingUser) {
      response.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
      return;
    }

    const user = new User({ name: normalizedName, email });
    await user.setPassword(password);
    await user.save();

    response.status(201).json({
      success: true,
      message: 'Registration successful.',
      token: createToken(user._id.toString()),
      user: safeUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      response.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
      return;
    }

    if (error?.name === 'ValidationError') {
      response.status(400).json({
        success: false,
        message: 'Registration details are invalid.',
      });
      return;
    }

    next(error);
  }
}

export async function login(request, response, next) {
  const { email: submittedEmail, password } = request.body ?? {};

  if (
    typeof submittedEmail !== 'string' ||
    typeof password !== 'string' ||
    !submittedEmail.trim() ||
    !password
  ) {
    response.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
    return;
  }

  try {
    const user = await User.findOne({
      email: submittedEmail.trim().toLowerCase(),
    }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      response.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      message: 'Login successful.',
      token: createToken(user._id.toString()),
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(request, response, next) {
  try {
    const user = await User.findById(request.user.id);
    if (!user) {
      response.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    response.status(200).json({
      success: true,
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCurrentUser(request, response, next) {
  const body = request.body ?? {};
  const fields = {};

  if (Object.hasOwn(body, 'name')) {
    if (
      typeof body.name !== 'string' ||
      !body.name.trim() ||
      body.name.trim().length > 100
    ) {
      response.status(400).json({
        success: false,
        message: 'Name must be between 1 and 100 characters.',
      });
      return;
    }
    fields.name = body.name.trim();
  }
  if (Object.hasOwn(body, 'currency')) {
    if (body.currency !== 'INR') {
      response.status(400).json({
        success: false,
        message: 'Only INR is supported.',
      });
      return;
    }
    fields.currency = 'INR';
  }
  if (Object.hasOwn(body, 'dateFormat')) {
    if (!['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].includes(body.dateFormat)) {
      response.status(400).json({
        success: false,
        message: 'Date format is invalid.',
      });
      return;
    }
    fields.dateFormat = body.dateFormat;
  }
  if (Object.keys(fields).length === 0) {
    response.status(400).json({
      success: false,
      message: 'Provide at least one profile field to update.',
    });
    return;
  }

  try {
    const user = await User.findByIdAndUpdate(
      request.user.id,
      { $set: fields },
      { new: true, runValidators: true },
    );
    if (!user) {
      response.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }
    response.status(200).json({
      success: true,
      user: safeUser(user),
    });
  } catch (error) {
    if (error?.name === 'ValidationError') {
      response.status(400).json({
        success: false,
        message: 'Profile details are invalid.',
      });
      return;
    }
    next(error);
  }
}
