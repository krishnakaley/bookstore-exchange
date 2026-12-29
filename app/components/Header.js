'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Form from 'next/form';
import { useSession } from 'next-auth/react';
import { signOut } from 'next-auth/react';
import { usePathname, useSearchParams } from 'next/navigation';
import { GENRES } from '../lib/genres';
import { genreHref } from '../lib/groupByGenre';

const ACCOUNT_LINKS = [
  { href: '/account', label: 'Dashboard' },
  { href: '/account/orders', label: 'My Orders' },
  { href: '/account/sales', label: 'My Sales' },
  { href: '/account/profile/myListings', label: 'My Listings' },
  { href: '/my-exchanges', label: 'My Requests' },
  { href: '/account/profile', label: 'Profile' },
];

// Search box with a genre picker. It shows the current search on the results page.
function SearchBar() {
  const params = useSearchParams();
  const search = params.get('search') || '';
  const genre = params.get('genre') || '';

  return (
    <Form
      key={`${search}|${genre}`}
      action="/books-items"
      role="search"
      className="flex h-12 w-full items-center gap-1 rounded-full border border-line bg-white p-1 text-ink shadow-sm focus-within:border-spine"
    >
      <select name="genre" defaultValue={genre} aria-label="Shelf to search" className="h-full max-w-28 rounded-l-full bg-paper-2 pl-3 pr-1 font-display text-sm italic sm:max-w-40">
        <option value="">All shelves</option>
        {GENRES.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
      <input name="search" defaultValue={search} placeholder="Which book are you after?" aria-label="Search books or authors" className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" />
      <button type="submit" className="h-full rounded-full bg-spine px-4 font-display text-sm font-semibold text-white hover:bg-spine-dark sm:px-6">
        Find<span className="hidden sm:inline"> a book</span>
      </button>
    </Form>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const headerRef = useRef(null);
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    if (status !== 'authenticated') return;

    async function fetchCartCount() {
      try {
        const response = await fetch('/api/cart', {
          cache: 'no-store',
        });

        if (!response.ok) return;

        const data = await response.json();
        setCartCount(data.items?.length ?? 0);
      } catch (error) {
        console.error('Failed to fetch cart:', error);
      }
    }

    fetchCartCount();

    window.addEventListener('cartUpdated', fetchCartCount);

    return () => {
      window.removeEventListener('cartUpdated', fetchCartCount);
    };
  }, [status]);
  const [requestCount, setRequestCount] = useState(0);

  // Escape closes the menus for keyboard users
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      setAccountOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Incoming requests waiting for an answer: recheck on navigation, after an action and every 30s
  useEffect(() => {
    if (status !== 'authenticated') return;

    async function fetchRequestCount() {
      try {
        const response = await fetch('/api/exchange-requests', {
          cache: 'no-store',
        });
        if (!response.ok) return;
        const data = await response.json();
        setRequestCount(
          data.receivedRequests.filter((r) => r.status === 'pending').length
        );
      } catch (error) {
        console.error('Failed to fetch requests:', error);
      }
    }

    fetchRequestCount();
    const timer = setInterval(fetchRequestCount, 30000);
    window.addEventListener('exchangesUpdated', fetchRequestCount);

    return () => {
      clearInterval(timer);
      window.removeEventListener('exchangesUpdated', fetchRequestCount);
    };
  }, [status, pathname]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMobileOpen(false);
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);
  // Counts only mean something while logged in
  const loggedIn = status === 'authenticated';
  const cartTotal = loggedIn ? cartCount : 0;
  const waiting = loggedIn ? requestCount : 0;

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      setAccountOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const closeMenus = () => {
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const badge =
    'absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-mustard px-1 font-mono text-[11px] font-bold text-spine-dark';
  const strip =
    'shrink-0 rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-paper-2 hover:text-ink';
  const drawerLink = 'block px-5 py-2.5 text-sm hover:bg-paper-2';

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-line bg-paper text-ink">
      {/* Main bar */}
      <div>
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" onClick={closeMenus} className="font-display text-2xl font-bold text-spine">
            📚 Book<span className="italic">Swap</span>
          </Link>

          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <Suspense fallback={<div className="h-12 rounded-full border border-line bg-white" />}>
              <SearchBar />
            </Suspense>
          </div>

          <div className="ml-auto flex items-center gap-5">
            {loggedIn ? (
              <div className="relative">
                <button onClick={() => setAccountOpen((v) => !v)} aria-expanded={accountOpen} className="text-left text-sm leading-tight">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-spine font-display font-bold text-white" title={session.user.name}>
                    {(session.user.name || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="sr-only">Account menu</span>
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[190px] rounded-lg border border-line bg-white p-1.5 text-ink shadow-lg">
                    {ACCOUNT_LINKS.map((l) => (
                      <Link key={l.href} href={l.href} onClick={closeMenus} className="block rounded px-3 py-2 text-sm hover:bg-paper-2">
                        {l.label}
                      </Link>
                    ))}
                    <hr className="my-1 border-line" />
                    <button onClick={() => signOut({ callbackUrl: '/login' })} className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-paper-2">
                      Log Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              status === 'unauthenticated' && (
                <Link href="/login" onClick={closeMenus} className="text-sm font-semibold">
                  Log In
                </Link>
              )
            )}
            {loggedIn && (
              <Link href="/my-exchanges" onClick={closeMenus} className="relative text-xl" aria-label={`Exchange requests: ${waiting} waiting`}>
                🔔
                {waiting > 0 && <span className={badge}>{waiting}</span>}
              </Link>
            )}
            <Link href="/cart" onClick={closeMenus} className="relative flex items-center gap-1.5 text-sm font-semibold">
              <span className="text-2xl">🛒</span>
              <span className="sr-only sm:not-sr-only">Cart</span>
              {cartTotal > 0 && <span className={badge}>{cartTotal}</span>}
            </Link>
          </div>
        </div>
      </div>

      {/* Genre links */}
      <nav aria-label="Genres">
        <div className="mx-auto flex max-w-[1280px] items-center gap-1 overflow-x-auto whitespace-nowrap px-3 pb-2 text-sm">
          <button onClick={() => setMobileOpen(true)} aria-expanded={mobileOpen} className={`${strip} font-semibold`}>
            ☰ Menu
          </button>
          <Link href="/books-items" className={strip}>Browse</Link>
          <Link href="/exchange" className={strip}>Exchange</Link>
          <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-line" />
          {GENRES.map((name) => (
            <Link key={name} href={genreHref(name)} className={strip}>{name}</Link>
          ))}
          <Link href="/newListing" className="ml-auto shrink-0 rounded-full border border-spine px-4 py-1.5 font-semibold text-spine hover:bg-spine hover:text-white">
            Swap or sell
          </Link>
        </div>
      </nav>

      {/* Side drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="h-full w-72 max-w-[85%] overflow-y-auto bg-white pb-8 text-ink shadow-xl">
            <div className="flex items-center justify-between bg-spine-dark px-5 py-4 text-white">
              <span className="font-semibold">{loggedIn ? `Hello, ${session.user.name}` : 'Welcome'}</span>
              <button onClick={closeMenus} aria-label="Close menu" className="text-xl">✕</button>
            </div>

            <h2 className="px-5 pt-4 pb-1 font-semibold">Shop by genre</h2>
            {GENRES.map((name) => (
              <Link key={name} href={genreHref(name)} onClick={closeMenus} className={drawerLink}>{name}</Link>
            ))}

            <h2 className="border-t border-line px-5 pt-4 pb-1 font-semibold">Discover</h2>
            <Link href="/" onClick={closeMenus} className={drawerLink}>Home</Link>
            <Link href="/books-items" onClick={closeMenus} className={drawerLink}>All books</Link>
            <Link href="/exchange" onClick={closeMenus} className={drawerLink}>Exchange</Link>
            <Link href="/newListing" onClick={closeMenus} className={drawerLink}>Sell a book</Link>

            <h2 className="border-t border-line px-5 pt-4 pb-1 font-semibold">Your account</h2>
            {(loggedIn
              ? ACCOUNT_LINKS
              : [
                  { href: '/login', label: 'Log In' },
                  { href: '/register', label: 'Register' },
                ]
            ).map((l) => (
              <Link key={l.href} href={l.href} onClick={closeMenus} className={drawerLink}>{l.label}</Link>
            ))}
            {loggedIn && (
              <button onClick={() => signOut({ callbackUrl: '/login' })} className={`${drawerLink} w-full text-left`}>
                Log Out
              </button>
            )}
          </div>
          <button aria-label="Close menu" onClick={closeMenus} className="flex-1 bg-black/50" />
        </div>
      )}
    </header>
  );
}
