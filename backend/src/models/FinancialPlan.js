import mongoose from 'mongoose';

const planGoalSchema = new mongoose.Schema({
  goalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FinancialGoal',
  },
  title: {
    type: String,
    required: true,
    trim: true,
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
  targetDate: Date,
});

const planAmountFields = {
  monthlyIncome: { type: Number, default: 0, min: 0 },
  fixedExpenses: { type: Number, default: 0, min: 0 },
  variableExpenses: { type: Number, default: 0, min: 0 },
  rent: { type: Number, default: 0, min: 0 },
  emi: { type: Number, default: 0, min: 0 },
  investments: { type: Number, default: 0, min: 0 },
  savings: { type: Number, default: 0, min: 0 },
  emergencyFund: { type: Number, default: 0, min: 0 },
};

const assumptionsField = {
  type: Map,
  of: Number,
  default: () => ({}),
};

const planSnapshotSchema = new mongoose.Schema(
  {
    name: String,
    description: String,
    ...planAmountFields,
    goals: [planGoalSchema],
    assumptions: assumptionsField,
  },
  { _id: false },
);

const financialPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    ...planAmountFields,
    goals: {
      type: [planGoalSchema],
      default: [],
    },
    assumptions: assumptionsField,
    isActive: {
      type: Boolean,
      default: false,
    },
    savedBaseline: {
      type: planSnapshotSchema,
      default: undefined,
    },
  },
  { timestamps: true },
);

financialPlanSchema.index({ userId: 1, isActive: 1 });
financialPlanSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);

const FinancialPlan =
  mongoose.models.FinancialPlan ||
  mongoose.model('FinancialPlan', financialPlanSchema);

export default FinancialPlan;
