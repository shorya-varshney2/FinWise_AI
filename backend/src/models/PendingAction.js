import mongoose from 'mongoose';

const pendingActionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actionType: {
      type: String,
      required: true,
      enum: [
        'create_transaction',
        'create_budget',
        'update_budget',
        'create_financial_goal',
        'contribute_to_goal',
        'update_active_plan',
      ],
    },
    arguments: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    preview: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    previewData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['pending', 'executing', 'completed', 'cancelled', 'expired'],
      default: 'pending',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    result: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true },
);

pendingActionSchema.index({ userId: 1, status: 1, expiresAt: 1 });
pendingActionSchema.index(
  { userId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  },
);

const PendingAction =
  mongoose.models.PendingAction ||
  mongoose.model('PendingAction', pendingActionSchema);

export default PendingAction;
