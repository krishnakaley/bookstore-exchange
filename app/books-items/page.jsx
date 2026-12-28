import Link from 'next/link';
import BookCard from '../components/BookCard';
import { getBooks } from '../lib/books';
import { GENRES } from '../lib/genres';
import { cleanText } from '../lib/search';
import { groupByGenre, genreHref } from '../lib/groupByGenre';

const CONDITIONS = [
  ['like-new', 'Like New'],
  ['good', 'Good'],
  ['fair', 'Fair'],
];
const TYPES = [
  ['new', 'Buy new'],
  ['exchange', 'Exchange'],
];
const SORTS = [
  ['newest', 'Newest'],
  ['price-low', 'Price: low to high'],
  ['price-high', 'Price: high to low'],
];

function Grid({ books }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
      {books.map((book) => (
        <BookCard
          key={book.id}
          id={book.id}
          title={book.title}
          author={book.author}
          price={book.price}
          imageUri={book.coverImageUrl}
          type={book.type}
          ownerId={book.ownerId}
          status={book.status}
          stock={book.stock}
        />
      ))}
    </div>
  );
}

export default async function BookItems({ searchParams }) {
  const params = await searchParams;
  const [search, genre, condition, type, sort] = ['search', 'genre', 'condition', 'type', 'sort'].map(
    (name) => cleanText(params[name])
  );
  const current = { search, genre, condition, type, sort };

  let books = await getBooks({ search, genre, condition });
  if (type === 'new' || type === 'exchange') books = books.filter((b) => b.type === type);

  // A search is already ordered by best match, unless another sort is picked
  const sorts = search ? [['', 'Best match'], ...SORTS] : SORTS;
  const activeSort = sort || (search ? '' : 'newest');
  if (activeSort === 'newest') {
    books.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  if (sort === 'price-low' || sort === 'price-high') {
    // Exchange books have no price, so only books for sale are compared
    const direction = sort === 'price-low' ? 1 : -1;
    books = books
      .filter((b) => b.type === 'new')
      .sort((a, b) => direction * (a.price - b.price));
  }

  // Keeps the other filters when one of them changes
  const hrefWith = (changes) => {
    const query = new URLSearchParams(
      Object.entries({ ...current, ...changes }).filter(([, value]) => value)
    ).toString();
    return query ? `/books-items?${query}` : '/books-items';
  };

  const isFiltered = Boolean(search || genre || condition || type || sort);
  const heading = search ? `Results for "${search}"` : genre || 'All books';

  const group = (title, name, options) => (
    <div className="mb-5">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <ul className="space-y-1 text-sm">
        {[['', 'All'], ...options].map(([value, label]) => (
          <li key={value}>
            <Link
              href={hrefWith({ [name]: value })}
              className={current[name] === value ? 'font-bold text-spine' : 'text-muted hover:text-spine'}
              aria-current={current[name] === value ? 'true' : undefined}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const filters = (
    <>
      {group('Genre', 'genre', GENRES.map((name) => [name, name]))}
      {group('Type', 'type', TYPES)}
      {group('Condition', 'condition', CONDITIONS)}
    </>
  );

  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-5 px-4 py-6 md:grid-cols-[200px_1fr]">
      <aside className="hidden h-fit rounded-lg border border-line bg-white p-4 md:block">{filters}</aside>
      <details className="rounded-lg border border-line bg-white p-3 md:hidden">
        <summary className="cursor-pointer text-sm font-semibold">Filters</summary>
        <div className="mt-3">{filters}</div>
      </details>

      <section className="min-w-0">
        <div className="mb-4 rounded-lg border border-line bg-white px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold">{heading}</h1>
            <span className="text-sm text-muted">
              {books.length} {books.length === 1 ? 'book' : 'books'}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Sort:</span>
            {sorts.map(([value, label]) => (
              <Link
                key={value}
                href={hrefWith({ sort: value })}
                className={`rounded-full border px-3 py-1 ${
                  activeSort === value ? 'border-spine bg-spine text-white' : 'border-line hover:bg-paper-2'
                }`}
              >
                {label}
              </Link>
            ))}
            {isFiltered && (
              <Link href="/books-items" className="ml-auto font-semibold text-spine hover:underline">
                Clear all
              </Link>
            )}
          </div>
          {sort.startsWith('price') && (
            <p className="mt-2 text-xs text-muted">Price sorting shows books for sale only.</p>
          )}
        </div>

        {books.length === 0 ? (
          <div className="rounded-lg border border-line bg-white py-12 text-center">
            <h2 className="mb-2 text-lg font-semibold">
              {isFiltered ? 'No books match your search' : 'No books available yet'}
            </h2>
            {search && (genre || condition || type) && (
              <Link
                href={hrefWith({ genre: '', condition: '', type: '', sort: '' })}
                className="mr-4 text-sm font-semibold text-spine underline"
              >
                Search all books for &quot;{search}&quot;
              </Link>
            )}
            <Link href={isFiltered ? '/books-items' : '/newListing'} className="text-sm font-semibold text-spine underline">
              {isFiltered ? 'Clear filters' : 'List a Book'}
            </Link>
          </div>
        ) : isFiltered ? (
          <Grid books={books} />
        ) : (
          // With no filters, books are grouped by genre
          groupByGenre(books).map(({ name, books: items, isOther }) => (
            <div key={name} className="mb-8">
              <div className="mb-3 flex items-baseline gap-4">
                <h2 className="text-xl font-semibold">{name}</h2>
                {!isOther && (
                  <Link href={genreHref(name)} className="text-sm font-semibold text-spine hover:underline">
                    See all {items.length}
                  </Link>
                )}
              </div>
              <Grid books={isOther ? items : items.slice(0, 4)} />
            </div>
          ))
        )}
      </section>
    </div>
  );
}
