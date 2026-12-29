import mongoose from 'mongoose';

// One attempt to pay online. The order is created only after Khalti confirms it.
const PaymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    transactionUuid: { type: String, required: true, unique: true },
    // Khalti's ID for this payment
    pidx: { type: String, index: true },
    items: [
      {
        bookId: mongoose.Schema.Types.ObjectId,
        title: String,
        price: Number,
        quantity: Number,
        sellerId: mongoose.Schema.Types.ObjectId,
      },
    ],
    total: { type: Number, required: true },
    buyerEmail: String,
    shipping: { name: String, address: String },
    status: {
      type: String,
      enum: ['pending', 'completed', 'paid_no_stock', 'failed'],
      default: 'pending',
    },
    transactionCode: String,
    orderId: mongoose.Schema.Types.ObjectId,
  },
  { timestamps: true }
);

export default mongoose.models.Payment ||
  mongoose.model('Payment', PaymentSchema);
