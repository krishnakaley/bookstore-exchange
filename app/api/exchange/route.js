import { getExchangeBooks } from '../../lib/books';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const books = await getExchangeBooks(Object.fromEntries(searchParams));

    return Response.json(books);
  } catch (error) {
    console.error('Error fetching exchange books:', error);
    return Response.json({ error: 'Failed to fetch books' }, { status: 500 });
  }
}
