import Book from '../models/booklisting';
import User from '../models/User';
import ExchangeRequest from '../models/ExchangeRequest';

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// True when another listing or a profile picture already uses this Cloudinary image
export async function imageInUse(publicId, exceptBookId) {
  const id = String(publicId);
  const filter = { coverImagePublicId: id };
  if (exceptBookId) filter._id = { $ne: exceptBookId };
  if (await Book.exists(filter)) return true;
  return Boolean(await User.exists({ image: { $regex: `/${escape(id)}(\\.|$)` } }));
}

export function wasTraded(bookId) {
  return ExchangeRequest.exists({
    status: { $in: ['accepted', 'completed'] },
    $or: [{ requestedBookId: bookId }, { offeredBookId: bookId }],
  });
}
