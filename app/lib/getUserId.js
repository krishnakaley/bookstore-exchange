import { getServerSession } from 'next-auth';
import { authOptions } from '../api/auth/[...nextauth]/route';
import { authenticateMobileRequest } from './mobileauth';

// Mobile sends a Bearer token; the website uses its session cookie
export async function getUserId(request) {
  if (request.headers.get('authorization')?.startsWith('Bearer ')) {
    return authenticateMobileRequest(request).userId || null;
  }
  const session = await getServerSession(authOptions);
  return session?.user?.id || null;
}
