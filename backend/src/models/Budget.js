import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Amount must be greater than zero.'],
    },
    spent: {
      type: Number,
      default: 0,
      min: [0, 'Spent cannot be negative.'],
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      validate: Number.isInteger,
    },
    year: {
      type: Number,
      required: true,
      min: 1900,
      max: 9999,
      validate: Number.isInteger,
    },
  },
  { timestamps: true },
);

budgetSchema.index({ userId: 1, year: 1, month: 1 });
budgetSchema.index(
  { userId: 1, category: 1, year: 1, month: 1 },
  { unique: true },
);

const Budget = mongoose.models.Budget || mongoose.model('Budget', budgetSchema);

export default Budget;
