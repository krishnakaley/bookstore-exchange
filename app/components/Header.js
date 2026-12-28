'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/books-items', label: 'Browse' },
  { href: '/exchange', label: 'Exchange' },
];

const ACCOUNT_LINKS = [
  { href: '/account', label: 'Dashboard' },
  { href: '/account/orders', label: 'My Orders' },
  { href: '/account/sales', label: 'My Sales' },
  { href: '/account/profile/myListings', label: 'My Listings' },
  { href: '/my-exchanges', label: 'My Requests' },
  { href: '/account/profile', label: 'Profile' },
];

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

  const isActive = (href) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const closeMenus = () => {
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const circle =
    'relative flex h-9 w-9 items-center justify-center rounded-full border border-white/30 hover:bg-white/10';
  const badge =
    'absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-mustard font-mono text-[10px] font-bold text-spine-dark';
  const menuLink =
    'block border-b border-[#3A5545] py-2.5 text-sm text-[#E7E1CE]';

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b-[3px] border-spine-dark bg-spine text-white"
    >
      <div className="mx-auto grid max-w-[1120px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 md:px-6">
        {/* Left: menu button on mobile, logo from tablet up */}
        <div className="flex items-center">
          <button
            className="text-2xl leading-none md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            ☰
          </button>
          <Link
            href="/"
            className="hidden items-center gap-2 font-display text-xl font-bold md:flex"
          >
            📚 BookSwap
          </Link>
        </div>

        {/* Centre: logo on mobile, links from tablet up */}
        <div className="flex justify-center">
          <Link
            href="/"
            onClick={closeMenus}
            className="flex items-center gap-2 font-display text-lg font-bold md:hidden"
          >
            📚 BookSwap
          </Link>
          <nav className="hidden gap-6 text-sm md:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={closeMenus}
                className={
                  isActive(l.href)
                    ? 'font-bold text-white'
                    : 'text-[#E7E1CE] hover:text-white'
                }
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right: requests, cart, account */}
        <div className="flex items-center justify-end gap-2.5">
          {loggedIn && (
            <Link
              href="/my-exchanges"
              onClick={closeMenus}
              className={circle}
              aria-label={`Exchange requests: ${waiting} waiting`}
            >
              🔔
              {waiting > 0 && <span className={badge}>{waiting}</span>}
            </Link>
          )}
          <Link
            href="/cart"
            onClick={closeMenus}
            className={`${circle} lg:hidden`}
            aria-label={`Cart: ${cartTotal}`}
          >
            🛒
            {cartTotal > 0 && <span className={badge}>{cartTotal}</span>}
          </Link>
          <Link
            href="/cart"
            onClick={closeMenus}
            className="hidden whitespace-nowrap text-sm lg:block"
          >
            🛒 Cart ({cartTotal})
          </Link>

          {loggedIn ? (
            <div className="relative hidden md:block">
              <button
                onClick={() => setAccountOpen((v) => !v)}
                className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold hover:bg-white/10"
                aria-expanded={accountOpen}
              >
                Account ▾
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[190px] rounded-lg border border-line bg-white p-1.5 text-ink shadow-lg">
                  <p className="px-3 py-1.5 text-xs text-muted">
                    {session.user.name}
                  </p>
                  {ACCOUNT_LINKS.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={closeMenus}
                      className="block rounded px-3 py-2 text-sm hover:bg-paper-2"
                    >
                      {l.label}
                    </Link>
                  ))}
                  <hr className="my-1 border-line" />
                  <button
                    onClick={() => signOut({ callbackUrl: '/login' })}
                    className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-paper-2"
                  >
                    Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            status === 'unauthenticated' && (
              <Link
                href="/login"
                onClick={closeMenus}
                className="hidden rounded-full bg-mustard px-4 py-1.5 text-sm font-semibold text-spine-dark hover:bg-mustard-dark md:block"
              >
                Log In
              </Link>
            )
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="bg-spine-dark px-5 pb-4 pt-2 md:hidden">
          {[
            ...NAV_LINKS,
            ...(loggedIn
              ? ACCOUNT_LINKS
              : [
                  { href: '/login', label: 'Log In' },
                  { href: '/register', label: 'Register' },
                ]),
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={closeMenus}
              className={menuLink}
            >
              {l.label}
            </Link>
          ))}
          {loggedIn && (
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="py-2.5 text-sm text-[#E7E1CE]"
            >
              Log Out
            </button>
          )}
        </div>
      )}
    </header>
  );
}
