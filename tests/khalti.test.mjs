import test from 'node:test';
import assert from 'node:assert/strict';
import { initiatePayment, lookupPayment, toPaisa } from '../app/lib/khalti.js';

process.env.KHALTI_SECRET_KEY = 'test-key';

// Stands in for Khalti's server, so the tests need no internet
function fakeKhalti(status, body) {
  globalThis.fetch = async (url, options) => {
    assert.match(
      String(url),
      /^https:\/\/dev\.khalti\.com\/api\/v2\/epayment\//
    );
    assert.equal(options.headers.Authorization, 'Key test-key');
    return new Response(JSON.stringify(body), { status });
  };
}

test('rupees are converted to paisa', () => {
  assert.equal(toPaisa(10), 1000);
  assert.equal(toPaisa(19.99), 1999);
});

test('initiate returns the payment link', async () => {
  fakeKhalti(200, {
    pidx: 'abc',
    payment_url: 'https://test-pay.khalti.com/?pidx=abc',
  });
  assert.equal((await initiatePayment({})).pidx, 'abc');
});

test('a wrong key is reported as an error', async () => {
  fakeKhalti(401, { detail: 'Invalid token.' });
  await assert.rejects(initiatePayment({}), /401/);
});

test('a cancelled payment keeps its status', async () => {
  fakeKhalti(400, { status: 'User canceled' });
  assert.equal((await lookupPayment('abc')).status, 'User canceled');
});
