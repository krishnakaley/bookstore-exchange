import { getServerSession } from 'next-auth';
import { v2 as cloudinary } from 'cloudinary';
import { authOptions } from '../auth/[...nextauth]/route';

const FOLDERS = { book: 'Bookswap/Book', profile: 'Bookswap/Profile' };

// Signs one image upload for a logged-in user. The API secret stays on the server.
export async function POST(request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: 'Please log in.' }, { status: 401 });
  }

  const { kind } = await request.json().catch(() => ({}));
  if (!Object.hasOwn(FOLDERS, kind)) {
    return Response.json({ error: 'Invalid upload type.' }, { status: 400 });
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return Response.json({ error: 'Image upload is not configured.' }, { status: 500 });
  }

  // The folder and formats are signed, so the browser cannot change them
  const params = {
    allowed_formats: 'jpg,png,webp,gif,heic',
    folder: `${FOLDERS[kind]}/${session.user.id}`,
    timestamp: Math.floor(Date.now() / 1000),
  };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);

  return Response.json({ cloudName, fields: { ...params, api_key: apiKey, signature } });
}
