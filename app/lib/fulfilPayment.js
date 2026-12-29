import connectDB from '../services/database/mongodb';
import Book from '../models/booklisting';
import Cart from '../models/cart';
import Order from '../models/order';
import Payment from '../models/payment';

class StockError extends Error {}

// Turns a paid attempt into an order, exactly once
export async function fulfilPayment(paymentId, transactionCode) {
  const db = await connectDB();
  try {
    await db.connection.transaction(async (session) => {
      // Only one request can move it out of "pending", so a page reload is harmless
      const payment = await Payment.findOneAndUpdate(
        { _id: paymentId, status: 'pending' },
        { status: 'completed', transactionCode },
        { session }
      );
      if (!payment) return;

      for (const item of payment.items) {
        const book = await Book.findOneAndUpdate(
          {
            _id: item.bookId,
            type: 'new',
            status: { $nin: ['pending', 'closed'] },
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { session }
        );
        if (!book) throw new StockError();
      }

      const [order] = await Order.create(
        [
          {
            userId: payment.userId,
            items: payment.items,
            total: payment.total,
            buyerEmail: payment.buyerEmail,
            shipping: payment.shipping,
            paymentMethod: 'khalti',
            paymentStatus: 'paid',
            transactionCode,
          },
        ],
        { session }
      );
      await Payment.updateOne(
        { _id: paymentId },
        { orderId: order._id },
        { session }
      );
      await Cart.updateOne(
        { userId: payment.userId },
        {
          $pull: {
            items: { bookId: { $in: payment.items.map((i) => i.bookId) } },
          },
        },
        { session }
      );
    });
  } catch (error) {
    if (!(error instanceof StockError)) throw error;
    // Money was taken but the book is gone: keep a record so it can be refunded
    await Payment.updateOne(
      { _id: paymentId, status: 'pending' },
      { status: 'paid_no_stock', transactionCode }
    );
  }
  return Payment.findById(paymentId).lean();
}
