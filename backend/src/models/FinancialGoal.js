import mongoose from 'mongoose';

const financialGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: [0.01, 'Target amount must be greater than zero.'],
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, 'Current amount cannot be negative.'],
    },
    targetDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'paused'],
      default: 'active',
    },
  },
  { timestamps: true },
);

financialGoalSchema.index({ userId: 1, status: 1 });

financialGoalSchema.pre('validate', function normalizeGoalState() {
  if (
    typeof this.targetAmount === 'number' &&
    typeof this.currentAmount === 'number' &&
    this.currentAmount > this.targetAmount
  ) {
    this.invalidate(
      'currentAmount',
      'Current amount cannot exceed the target amount.',
    );
  }

  if (
    typeof this.targetAmount === 'number' &&
    typeof this.currentAmount === 'number' &&
    this.currentAmount >= this.targetAmount
  ) {
    this.status = 'completed';
  }
});

const FinancialGoal =
  mongoose.models.FinancialGoal ||
  mongoose.model('FinancialGoal', financialGoalSchema);

export default FinancialGoal;
