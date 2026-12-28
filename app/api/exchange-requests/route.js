import mongoose from 'mongoose';
import { getUserId } from '../../lib/getUserId';
import connectDB from '../../services/database/mongodb';
import Book from '../../models/booklisting';
import ExchangeRequest from '../../models/ExchangeRequest';
import '../../models/User';

const fail = (error, status = 400) => Response.json({ error }, { status });
const validId = (id) => mongoose.isValidObjectId(id);

// Builds the unique index before the first request is saved. If old duplicates
// stop it, requests still work and the reason is logged.
let indexReady;
const ensureIndex = () =>
  (indexReady ??= ExchangeRequest.createIndexes().catch((error) => {
    indexReady = undefined;
    console.error('Exchange request index not created:', error.message);
  }));
// Optional, so clients that do not send it yet keep working
const validEmail = (email) =>
  email === undefined ||
  (typeof email === 'string' &&
    email.trim().length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

// Gives each side the other's email, and only for an accepted request
const withContact =
  (theirs) =>
  ({ requesterEmail, ownerEmail, ...request }) => {
    const shared =
      request.status === 'accepted' && requesterEmail && ownerEmail;
    if (!shared) return request;
    return {
      ...request,
      contactEmail: theirs === 'owner' ? ownerEmail : requesterEmail,
    };
  };

export async function GET(request) {
  const me = await getUserId(request);
  if (!me) return fail('Please log in.', 401);
  await connectDB();

  const find = (filter) =>
    ExchangeRequest.find(filter)
      .select('+requesterEmail +ownerEmail')
      .populate('requestedBookId offeredBookId', 'title')
      .populate('ownerId requesterId', 'name')
      .sort({ createdAt: -1 })
      .lean();

  const [sentRequests, receivedRequests] = await Promise.all([
    find({ requesterId: me }),
    find({ ownerId: me }),
  ]);
  return Response.json({
    sentRequests: sentRequests.map(withContact('owner')),
    receivedRequests: receivedRequests.map(withContact('requester')),
  });
}

export async function POST(request) {
  const me = await getUserId(request);
  if (!me) return fail('Please log in.', 401);

  const { requestedBookId, offeredBookId, message, contactEmail } =
    await request.json();
  if (!validId(requestedBookId) || !validId(offeredBookId))
    return fail('Invalid book.');
  if (!validEmail(contactEmail)) return fail('Enter a valid contact email.');
  await connectDB();

  const [wanted, offered] = await Promise.all([
    Book.findById(requestedBookId),
    Book.findById(offeredBookId),
  ]);
  const open = (b) => b && b.type === 'exchange' && b.status === 'open';
  if (!open(wanted) || !open(offered))
    return fail('Both books must be open for exchange.');
  if (String(wanted.ownerId) === me)
    return fail('You cannot request your own book.');
  if (String(offered.ownerId) !== me)
    return fail('You can only offer your own book.', 403);
  if (
    await ExchangeRequest.exists({
      requestedBookId,
      requesterId: me,
      status: 'pending',
    })
  ) {
    return fail('You already have a pending request for this book.', 409);
  }

  await ensureIndex();
  try {
    await ExchangeRequest.create({
      requestedBookId,
      offeredBookId,
      requesterId: me,
      ownerId: wanted.ownerId,
      requesterEmail: contactEmail,
      message: String(message || '').slice(0, 500),
    });
  } catch (error) {
    // 11000: another submission saved the same pending request first
    if (error?.code !== 11000) throw error;
    return fail('You already have a pending request for this book.', 409);
  }
  return Response.json({ message: 'Request sent.' }, { status: 201 });
}

export async function PATCH(request) {
  const me = await getUserId(request);
  if (!me) return fail('Please log in.', 401);

  const { requestId, action, contactEmail } = await request.json();
  const status = {
    accept: 'accepted',
    reject: 'rejected',
    cancel: 'cancelled',
  }[action];
  if (!status || !validId(requestId)) return fail('Invalid request.');
  if (action === 'accept' && !validEmail(contactEmail)) {
    return fail('Enter a valid contact email.');
  }
  const db = await connectDB();

  try {
    await db.connection.transaction(async (session) => {
      const who = action === 'cancel' ? { requesterId: me } : { ownerId: me };
      const found = await ExchangeRequest.findOneAndUpdate(
        { _id: requestId, status: 'pending', ...who },
        action === 'accept' ? { status, ownerEmail: contactEmail } : { status },
        { session }
      );
      if (!found) throw new Error('Request is no longer available.');
      if (action !== 'accept') return;

      const ids = [found.requestedBookId, found.offeredBookId];
      const closed = await Book.updateMany(
        { _id: { $in: ids }, status: 'open' },
        { status: 'closed' },
        { session }
      );
      if (closed.modifiedCount !== 2)
        throw new Error('One of the books is no longer open.');

      await ExchangeRequest.updateMany(
        {
          status: 'pending',
          $or: [
            { requestedBookId: { $in: ids } },
            { offeredBookId: { $in: ids } },
          ],
        },
        { status: 'rejected' },
        { session }
      );
    });
  } catch (error) {
    return fail(error.message, 409);
  }
  return Response.json({ message: `Request ${status}.` });
}
