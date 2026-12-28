import { GENRES } from './genres';

// Older listings may hold a list such as "Fiction, Romance"
const genresOf = (book) =>
  String(book.genre || '')
    .split(',')
    .map((g) => g.trim().toLowerCase());

// One group per genre that has books, then everything else
export function groupByGenre(books) {
  const groups = GENRES.map((name) => ({
    name,
    books: books.filter((book) => genresOf(book).includes(name.toLowerCase())),
  })).filter((group) => group.books.length > 0);

  const listed = new Set(groups.flatMap((group) => group.books.map((b) => b.id)));
  const others = books.filter((book) => !listed.has(book.id));
  if (others.length) groups.push({ name: 'More books', books: others, isOther: true });
  return groups;
}

export const genreHref = (name) => `/books-items?genre=${encodeURIComponent(name)}`;
