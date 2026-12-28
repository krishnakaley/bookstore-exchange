import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '../api/auth/[...nextauth]/route';

const LINKS = [
  ['/account/orders', 'My Orders'],
  ['/account/sales', 'My Sales'],
  ['/account/profile/myListings', 'My Listings'],
  ['/my-exchanges', 'My Exchanges'],
  ['/account/profile', 'Profile'],
];

export default async function AccountPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect('/login');

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl font-bold">Welcome, {session.user.name}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-lg border border-line bg-white p-6 font-semibold">{label}</Link>
        ))}
      </div>
    </main>
  );
}
