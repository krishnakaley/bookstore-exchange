import Link from 'next/link';
import { GENRES } from '../lib/genres';

const inputClass =
  'w-full px-3 py-2 border border-line rounded-md text-sm bg-white text-ink outline-none focus:border-spine';

// Search, genre and condition filters. `action` is the page that shows results.
export default function BookFilters({ action, search, genre, condition }) {
  return (
    // The key resets the boxes when the URL changes, e.g. after Clear
    <form
      key={`${search}|${genre}|${condition}`}
      action={action}
      className="mb-8 grid gap-3 rounded-lg border border-line bg-paper-2 p-4 md:grid-cols-[1fr_180px_160px_auto_auto]"
    >
      <input
        name="search"
        defaultValue={search}
        placeholder="Search by title or author"
        aria-label="Search by title or author"
        className={inputClass}
      />
      <select
        name="genre"
        defaultValue={genre}
        aria-label="Genre"
        className={inputClass}
      >
        <option value="">All genres</option>
        {GENRES.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <select
        name="condition"
        defaultValue={condition}
        aria-label="Condition"
        className={inputClass}
      >
        <option value="">Any condition</option>
        <option value="like-new">Like New</option>
        <option value="good">Good</option>
        <option value="fair">Fair</option>
      </select>
      <button
        type="submit"
        className="rounded-md bg-spine px-5 py-2 text-sm font-semibold text-white hover:bg-spine-dark"
      >
        Search
      </button>
      <Link
        href={action}
        className="self-center px-3 text-sm font-semibold text-spine"
      >
        Clear
      </Link>
    </form>
  );
}
