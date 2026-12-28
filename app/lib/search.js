// Turns what a person types into a forgiving book search

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Punctuation people often leave out, as in "Sorcerer's" or "Spider-Man"
const OPTIONAL = /['’.,:\-]/g;
const GAP = "['’.,:\\-]*";

// A repeated URL value (?search=a&search=b) arrives as a list
export const cleanText = (value) =>
  String((Array.isArray(value) ? value[0] : value) ?? '')
    .trim()
    .slice(0, 100);

// One pattern per word, so word order does not matter
function patterns(search) {
  return cleanText(search)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8)
    .map((word) => {
      const letters = Array.from(word.replace(OPTIONAL, '') || word);
      return letters.map(escapeRegex).join(GAP);
    });
}

// Every word must appear in the title, author or genre.
// Returns null when there is nothing to search for.
export function searchFilter(search) {
  const words = patterns(search);
  if (!words.length) return null;

  return words.map((pattern) => ({
    $or: ['title', 'author', 'genre'].map((field) => ({
      [field]: { $regex: pattern, $options: 'i' },
    })),
  }));
}

// Best matches first: title before author, and a word start before mid-word
export function rankBySearch(books, search) {
  const words = patterns(search);
  if (!words.length) return books;

  const regexes = words.map((p) => [new RegExp(p, 'i'), new RegExp(`(^|\\s)${p}`, 'i')]);
  const phrase = new RegExp(words.join('\\s+'), 'i');

  const score = (book) => {
    const title = String(book.title || '');
    const author = String(book.author || '');
    let total = phrase.test(title) ? 10 : 0;
    for (const [anywhere, wordStart] of regexes) {
      if (wordStart.test(title)) total += 4;
      else if (anywhere.test(title)) total += 2;
      if (wordStart.test(author)) total += 2;
      else if (anywhere.test(author)) total += 1;
    }
    return total;
  };

  return [...books].sort((a, b) => score(b) - score(a));
}
