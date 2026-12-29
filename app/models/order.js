import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: [
      {
        bookId: mongoose.Schema.Types.ObjectId,
        title: String,
        price: Number,
        quantity: Number,
        sellerId: mongoose.Schema.Types.ObjectId,
        sellerEmail: String,
      },
    ],
    buyerEmail: String,
    total: Number,
    shipping: { name: String, address: String },
    status: { type: String, default: 'confirmed' },
    paymentMethod: {
      type: String,
      enum: ['cod', 'esewa', 'khalti', 'demo'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'simulated'],
      default: 'unpaid',
    },
    transactionCode: String,
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
