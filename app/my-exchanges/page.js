'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';

export default function MyExchangesPage() {
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { data: session } = useSession();
  const [typedEmails, setTypedEmails] = useState({});
  const emailFor = (id) => typedEmails[id] ?? session?.user?.email ?? '';

  async function fetchExchangeRequests() {
    try {
      setError('');

      const response = await fetch('/api/exchange-requests');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch requests.');
      }

      setSentRequests(data.sentRequests || []);
      setReceivedRequests(data.receivedRequests || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(fetchExchangeRequests);
  }, []);

  async function handleAction(requestId, action) {
    const actionText = {
      accept: 'accept this exchange',
      reject: 'reject this exchange',
      cancel: 'cancel this exchange',
    };

    const contactEmail =
      action === 'accept' ? emailFor(requestId).trim() : undefined;
    if (
      action === 'accept' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
    ) {
      setMessage('');
      setError('Enter a valid contact email before accepting.');
      return;
    }

    if (!window.confirm(`Are you sure you want to ${actionText[action]}?`)) {
      return;
    }

    try {
      setActionLoading(`${action}-${requestId}`);
      setError('');
      setMessage('');

      const response = await fetch('/api/exchange-requests', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requestId,
          action,
          contactEmail,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update exchange request.');
      }

      setMessage(data.message);
      await fetchExchangeRequests();
      window.dispatchEvent(new Event('exchangesUpdated'));
    } catch (error) {
      setError(error.message);
    } finally {
      setActionLoading('');
    }
  }

  if (loading) {
    return (
      <main className="p-8">
        <p>Loading exchange requests...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 font-display text-3xl font-semibold text-ink">
          My Exchanges
        </h1>

        {error && (
          <p className="mb-6 rounded-md bg-red-100 p-3 text-red-700">{error}</p>
        )}

        {message && (
          <p className="mb-6 rounded-md border border-spine bg-paper-2 p-3 text-spine">
            {message}
          </p>
        )}

        {/* Sent Requests */}
        <section className="mb-10">
          <h2 className="mb-4 font-display text-2xl font-semibold text-ink">
            Sent Requests
          </h2>

          {sentRequests.length === 0 ? (
            <p className="text-muted">
              You have not sent any exchange requests.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {sentRequests.map((exchange) => (
                <div
                  key={exchange._id}
                  className="rounded-lg border border-line bg-white p-5"
                >
                  <h3 className="font-display text-lg font-semibold">
                    {exchange.requestedBookId?.title ||
                      'Requested book unavailable'}
                  </h3>

                  <p className="mt-2 text-muted">
                    Offered book:{' '}
                    {exchange.offeredBookId?.title ||
                      'Offered book unavailable'}
                  </p>

                  <p className="mt-2 text-sm text-muted">
                    Owner:{' '}
                    {exchange.ownerId?.name ||
                      exchange.ownerId?.email ||
                      'Unknown'}
                  </p>

                  <p className="mt-3">
                    Status:{' '}
                    <span className="font-semibold capitalize">
                      {exchange.status}
                    </span>
                  </p>

                  {exchange.contactEmail && (
                    <p className="mt-2 text-sm break-all">
                      Contact:{' '}
                      <a
                        href={`mailto:${exchange.contactEmail}`}
                        className="font-semibold text-spine underline"
                      >
                        {exchange.contactEmail}
                      </a>
                    </p>
                  )}

                  {exchange.message && (
                    <p className="mt-2 text-sm text-muted">
                      Message: {exchange.message}
                    </p>
                  )}

                  {exchange.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleAction(exchange._id, 'cancel')}
                      disabled={actionLoading === `cancel-${exchange._id}`}
                      className="mt-4 rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-paper-2 disabled:opacity-50"
                    >
                      {actionLoading === `cancel-${exchange._id}`
                        ? 'Cancelling...'
                        : 'Cancel Request'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Received Requests */}
        <section>
          <h2 className="mb-4 font-display text-2xl font-semibold text-ink">
            Received Requests
          </h2>

          {receivedRequests.length === 0 ? (
            <p className="text-muted">
              You have not received any exchange requests.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {receivedRequests.map((exchange) => (
                <div
                  key={exchange._id}
                  className="rounded-lg border border-line bg-white p-5"
                >
                  <h3 className="font-display text-lg font-semibold">
                    {exchange.requestedBookId?.title || 'Your book unavailable'}
                  </h3>

                  <p className="mt-2 text-muted">
                    Offered book:{' '}
                    {exchange.offeredBookId?.title ||
                      'Offered book unavailable'}
                  </p>

                  <p className="mt-2 text-sm text-muted">
                    Requester:{' '}
                    {exchange.requesterId?.name ||
                      exchange.requesterId?.email ||
                      'Unknown'}
                  </p>

                  <p className="mt-3">
                    Status:{' '}
                    <span className="font-semibold capitalize">
                      {exchange.status}
                    </span>
                  </p>

                  {exchange.contactEmail && (
                    <p className="mt-2 text-sm break-all">
                      Contact:{' '}
                      <a
                        href={`mailto:${exchange.contactEmail}`}
                        className="font-semibold text-spine underline"
                      >
                        {exchange.contactEmail}
                      </a>
                    </p>
                  )}

                  {exchange.message && (
                    <p className="mt-2 text-sm text-muted">
                      Message: {exchange.message}
                    </p>
                  )}

                  {exchange.status === 'pending' && (
                    <label className="mt-4 block text-sm font-semibold">
                      Your contact email
                      <input
                        type="email"
                        value={emailFor(exchange._id)}
                        onChange={(event) =>
                          setTypedEmails((prev) => ({
                            ...prev,
                            [exchange._id]: event.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-md border border-line p-2 font-normal"
                      />
                      <span className="mt-1 block font-normal text-muted">
                        Shared only if you accept.
                      </span>
                    </label>
                  )}
                  {exchange.status === 'pending' && (
                    <div className="mt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleAction(exchange._id, 'accept')}
                        disabled={
                          actionLoading === `accept-${exchange._id}` ||
                          actionLoading === `reject-${exchange._id}`
                        }
                        className="rounded-md bg-spine px-4 py-2 text-sm font-semibold text-white hover:bg-spine-dark disabled:opacity-50"
                      >
                        {actionLoading === `accept-${exchange._id}`
                          ? 'Accepting...'
                          : 'Accept'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAction(exchange._id, 'reject')}
                        disabled={
                          actionLoading === `accept-${exchange._id}` ||
                          actionLoading === `reject-${exchange._id}`
                        }
                        className="rounded-md border border-spine px-4 py-2 text-sm font-semibold text-spine hover:bg-paper-2 disabled:opacity-50"
                      >
                        {actionLoading === `reject-${exchange._id}`
                          ? 'Rejecting...'
                          : 'Reject'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
