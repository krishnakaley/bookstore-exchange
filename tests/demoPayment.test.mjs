import test from 'node:test';
import assert from 'node:assert/strict';
import { demoEnabled, paymentFields } from '../app/lib/demoPayment.js';

test('demo payment is off unless switched on', () => {
  delete process.env.NEXT_PUBLIC_DEMO_PAYMENT;
  assert.equal(demoEnabled(), false);
  process.env.NEXT_PUBLIC_DEMO_PAYMENT = 'true';
  assert.equal(demoEnabled(), true);
});

test('a demo order is never marked as paid', () => {
  const fields = paymentFields('demo');
  assert.equal(fields.paymentStatus, 'simulated');
  assert.match(fields.transactionCode, /^DEMO-[0-9A-F]{8}$/);
});

test('any other method is cash on delivery', () => {
  assert.deepEqual(paymentFields(undefined), {
    paymentMethod: 'cod',
    paymentStatus: 'unpaid',
  });
});
