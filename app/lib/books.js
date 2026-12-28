import connectDB from '../services/database/mongodb';
import Books from '../models/booklisting';
import '../models/User';
import { searchFilter, rankBySearch } from './search';

// Treat a genre from the URL as plain text, not as a regex pattern
const escapeRegex = (text) =>
  String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Matches a whole genre, including one entry of a list like "Fiction, Romance",
// so "Fiction" does not match "Non-Fiction" or "Science Fiction"
const genreIs = (genre) => ({
  $regex: `(^|,)\\s*${escapeRegex(genre)}\\s*(,|$)`,
  $options: 'i',
});

export async function getFeaturedBooks() {
  await connectDB();

  const books = await Books.aggregate([
    { $match: { status: { $nin: ['pending', 'closed'] } } },
    { $sample: { size: 8 } },
  ]);

  return books.map((book) => ({
    ...book,
    id: book._id.toString(),
  }));
}
export async function getMyBooks({ id }) {
  await connectDB();
  const books = await Books.find({ id })

    .lean();

  return books.map((book) => ({
    ...book,
    id: book._id.toString(),
  }));
}
// All books for the Browse page, optionally filtered by text, genre and condition
export async function getBooks({
  search = '',
  genre = '',
  condition = '',
} = {}) {
  await connectDB();

  const filter = { status: { $nin: ['pending', 'closed'] } };
  if (genre) filter.genre = genreIs(genre);
  if (['like-new', 'good', 'fair'].includes(condition)) {
    filter.condition = condition;
  }
  const words = searchFilter(search);
  if (words) filter.$and = words;

  const books = await Books.find(filter).lean();

  return rankBySearch(books, search).map((book) => ({
    ...book,
    id: book._id.toString(),
  }));
}
export async function getBookDetails({ id }) {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectDB();

  const book = await Books.findById(id)
    .populate('ownerId', 'name image')
    .lean();
  return book;
}

// Open exchange listings, optionally filtered by title/author, genre and condition
export async function getExchangeBooks({
  search = '',
  genre = '',
  condition = '',
} = {}) {
  await connectDB();

  const filter = { type: 'exchange', status: 'open' };
  if (genre) filter.genre = genreIs(genre);
  if (['like-new', 'good', 'fair'].includes(condition)) {
    filter.condition = condition;
  }
  const words = searchFilter(search);
  if (words) filter.$and = words;

  const books = await Books.find(filter).sort({ createdAt: -1 }).lean();

  return rankBySearch(books, search).map((book) => ({ ...book, id: book._id.toString() }));
}
