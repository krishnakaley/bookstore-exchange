// Asks the image host for a cover sized for a card, not the full original
export function smallCover(url) {
  if (!url) return url;
  if (url.startsWith('https://covers.openlibrary.org/')) {
    return url.replace(/-L\.jpg/, '-M.jpg');
  }
  if (url.startsWith('https://res.cloudinary.com/')) {
    return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_limit,w_400/');
  }
  return url;
}
