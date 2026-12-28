import connectDB from '../services/database/mongodb';
import Books from '../models/booklisting';
import '../models/User';

// Treat what the user typed as plain text, not as a regex pattern
const escapeRegex = (text) =>
  String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Matches text anywhere in a field, ignoring case
const contains = (text) => ({ $regex: escapeRegex(text), $options: 'i' });

// Matches a whole genre, including one entry of a list like "Fiction, Romance",
// so "Fiction" does not match "Non-Fiction" or "Science Fiction"
const genreIs = (genre) => ({
  $regex: `(^|,)\\s*${escapeRegex(genre)}\\s*(,|$)`,
  $options: 'i',
});

export async function getFeaturedBooks() {
  await connectDB();

  const books = await Books.aggregate([{ $sample: { size: 8 } }]);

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
export async function getBooks(search = '') {
  await connectDB();

  console.log('GET BOOKS SEARCH:', search);

  search = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const query = search
    ? {
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { author: { $regex: search, $options: 'i' } },
          { genre: { $regex: search, $options: 'i' } },
        ],
      }
    : {};

  console.log('MONGO QUERY:', query);

  const books = await Books.find(query).lean();

  console.log('FOUND BOOKS:', books.length);

  return books.map((book) => ({
    ...book,
    id: book._id.toString(),
  }));
}
export async function getBookDetails({ id }) {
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
  if (search) {
    filter.$or = [{ title: contains(search) }, { author: contains(search) }];
  }

  const books = await Books.find(filter).sort({ createdAt: -1 }).lean();

  return books.map((book) => ({ ...book, id: book._id.toString() }));
}
