import mongoose from 'mongoose';

const ExchangeRequestSchema = new mongoose.Schema(
  {
    requestedBookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },

    offeredBookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },

    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    message: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // Contact emails, hidden from queries unless asked for by name
    requesterEmail: { type: String, trim: true, maxlength: 254, select: false },
    ownerEmail: { type: String, trim: true, maxlength: 254, select: false },

    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.ExchangeRequest ||
  mongoose.model('ExchangeRequest', ExchangeRequestSchema);
