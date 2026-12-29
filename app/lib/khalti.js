// Khalti ePayment (KPG-2). Server only: the secret key must never reach the browser.

function khaltiConfig() {
  const secret = process.env.KHALTI_SECRET_KEY?.trim();
  if (!secret) throw new Error('KHALTI_SECRET_KEY is not set.');
  const baseUrl =
    process.env.KHALTI_ENV === 'production'
      ? 'https://khalti.com/api/v2'
      : 'https://dev.khalti.com/api/v2';
  return { secret, baseUrl };
}

async function callKhalti(path, body) {
  const { secret, baseUrl } = khaltiConfig();
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

// Khalti counts in paisa: Rs. 1 = 100 paisa
export const toPaisa = (rupees) => Math.round(rupees * 100);

// Creates a payment and returns { pidx, payment_url }
export async function initiatePayment(payload) {
  const { ok, status, data } = await callKhalti('/epayment/initiate/', payload);
  if (!ok || !data.pidx || !data.payment_url) {
    throw new Error(
      `Khalti initiate failed (${status}): ${JSON.stringify(data)}`
    );
  }
  return data;
}

// Asks Khalti what really happened. Cancelled and expired payments come back
// with HTTP 400 but still carry a status, so the status is what matters.
export async function lookupPayment(pidx) {
  const { status, data } = await callKhalti('/epayment/lookup/', { pidx });
  if (!data.status) {
    throw new Error(
      `Khalti lookup failed (${status}): ${JSON.stringify(data)}`
    );
  }
  return data;
}
