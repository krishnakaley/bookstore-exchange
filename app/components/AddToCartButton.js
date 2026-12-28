'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';

const primary =
  'rounded-md bg-spine px-4 py-2 text-sm font-semibold text-white hover:bg-spine-dark';
const secondary =
  'rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-paper-2';

// Opens as a true modal: focus stays inside and Escape closes it
const openModal = (node) => {
  if (node && !node.open) node.showModal();
};

export default function AddToCartButton({ bookId }) {
  const [loading, setLoading] = useState(false);
  const [popup, setPopup] = useState(null);
  const close = () => setPopup(null);

  async function addToCart() {
    try {
      setLoading(true);

      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId, quantity: 1 }),
      });

      if (response.status === 401) {
        const here = window.location.pathname + window.location.search;
        setPopup({
          title: 'Log in to continue',
          text: 'You need an account to add books to your cart.',
          href: `/login?callbackUrl=${encodeURIComponent(here)}`,
          action: 'Log in',
        });
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setPopup({
          title: 'Not added',
          text: data.message || 'Could not add book to cart.',
        });
        return;
      }

      window.dispatchEvent(new Event('cartUpdated'));
      setPopup({
        title: 'Added to cart',
        text: 'The book is in your cart.',
        href: '/cart',
        action: 'View cart',
      });
    } catch (error) {
      console.error('Add to cart error:', error);
      setPopup({
        title: 'Not added',
        text: 'Something went wrong. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={addToCart}
        disabled={loading}
        className="bg-spine hover:bg-spine-dark text-white text-sm font-semibold px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
      >
        {loading ? 'Adding...' : 'Add to cart'}
      </button>

      {popup &&
        createPortal(
          <dialog
            ref={openModal}
            onClose={close}
            // Stops clicks here from also opening the book card behind
            onClick={(event) => event.stopPropagation()}
            aria-labelledby="cart-popup-title"
            className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-line bg-white p-6 text-center text-ink shadow-xl backdrop:bg-black/40"
          >
            <h2
              id="cart-popup-title"
              className="font-display text-xl font-bold"
            >
              {popup.title}
            </h2>
            <p className="mt-2 text-sm text-muted">{popup.text}</p>
            <div className="mt-5 flex justify-center gap-3">
              <button type="button" onClick={close} className={secondary}>
                {popup.href ? 'Keep browsing' : 'Close'}
              </button>
              {popup.href && (
                <Link href={popup.href} onClick={close} className={primary}>
                  {popup.action}
                </Link>
              )}
            </div>
          </dialog>,
          document.body
        )}
    </>
  );
}
