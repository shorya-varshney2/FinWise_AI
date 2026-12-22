import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      required: true,
      enum: ['user', 'assistant'],
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },
    simulation: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    pendingAction: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const chatHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinancialPlan',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: 'New conversation',
    },
    messages: {
      type: [chatMessageSchema],
      default: [],
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
    },
    message: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

chatHistorySchema.index({ userId: 1, updatedAt: -1 });
chatHistorySchema.index({ userId: 1, planId: 1, updatedAt: -1 });

const ChatHistory =
  mongoose.models.ChatHistory ||
  mongoose.model('ChatHistory', chatHistorySchema);

export default ChatHistory;
