// eSewa ePay v2 helpers. Server only: the secret key must never reach the browser.
import crypto from 'node:crypto';

// With no settings at all, eSewa's public test (sandbox) values are used
export function esewaConfig() {
  const live = process.env.ESEWA_ENV === 'production';
  const productCode =
    process.env.ESEWA_PRODUCT_CODE || (live ? '' : 'EPAYTEST');
  const secret =
    process.env.ESEWA_SECRET_KEY || (live ? '' : '8gBm/:&EnhH.1/q');
  if (!productCode || !secret) throw new Error('eSewa is not configured.');

  return {
    productCode,
    secret,
    formUrl: live
      ? 'https://epay.esewa.com.np/api/epay/main/v2/form'
      : 'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
    statusUrl: live
      ? 'https://epay.esewa.com.np/api/epay/transaction/status/'
      : 'https://rc.esewa.com.np/api/epay/transaction/status/',
  };
}

export function sign(message, secret) {
  return crypto.createHmac('sha256', secret).update(message).digest('base64');
}

// Fields of the form that the browser posts to eSewa
export function paymentFields({ total, transactionUuid, origin }) {
  const { productCode, secret } = esewaConfig();
  const amount = String(total);
  return {
    amount,
    tax_amount: '0',
    total_amount: amount,
    transaction_uuid: transactionUuid,
    product_code: productCode,
    product_service_charge: '0',
    product_delivery_charge: '0',
    success_url: `${origin}/api/payments/esewa/success`,
    failure_url: `${origin}/api/payments/esewa/failure`,
    signed_field_names: 'total_amount,transaction_uuid,product_code',
    signature: sign(
      `total_amount=${amount},transaction_uuid=${transactionUuid},product_code=${productCode}`,
      secret
    ),
  };
}

// Reads a value exactly as eSewa wrote it, so 100.0 does not turn into 100
function rawValue(json, key) {
  const match = json.match(
    new RegExp(`"${key}"\\s*:\\s*(?:"([^"]*)"|([^,}\\s]+))`)
  );
  return match ? (match[1] ?? match[2]) : undefined;
}

// Decodes the ?data= value from eSewa. Returns null if the signature is wrong.
export function readResponse(data) {
  if (!data) return null;
  const { secret } = esewaConfig();
  try {
    const json = Buffer.from(data.replace(/ /g, '+'), 'base64').toString(
      'utf8'
    );
    const body = JSON.parse(json);
    const names = String(body.signed_field_names).split(',');
    const needed = [
      'status',
      'total_amount',
      'transaction_uuid',
      'product_code',
    ];
    if (!needed.every((name) => names.includes(name))) return null;

    const message = names
      .map((name) => `${name}=${rawValue(json, name)}`)
      .join(',');
    const expected = Buffer.from(sign(message, secret));
    const received = Buffer.from(String(body.signature));
    if (expected.length !== received.length) return null;
    return crypto.timingSafeEqual(expected, received) ? body : null;
  } catch {
    return null;
  }
}

// Asks eSewa's server directly whether the money was really paid
export async function checkStatus({ total, transactionUuid }) {
  const { productCode, statusUrl } = esewaConfig();
  const query = new URLSearchParams({
    product_code: productCode,
    total_amount: String(total),
    transaction_uuid: transactionUuid,
  });
  const response = await fetch(`${statusUrl}?${query}`, { cache: 'no-store' });
  if (!response.ok)
    throw new Error(`eSewa status check failed: ${response.status}`);
  return response.json();
}
