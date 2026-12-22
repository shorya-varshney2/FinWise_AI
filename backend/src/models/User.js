import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR'],
      trim: true,
    },
    dateFormat: {
      type: String,
      default: 'DD/MM/YYYY',
      trim: true,
    },
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.password = await bcrypt.hash(password, SALT_ROUNDS);
  this.$locals.passwordIsHashed = true;
};

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }

  if (this.$locals.passwordIsHashed) {
    delete this.$locals.passwordIsHashed;
    return;
  }

  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
