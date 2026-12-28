import test from 'node:test';
import assert from 'node:assert/strict';
import { sign, paymentFields, readResponse } from '../app/lib/esewa.js';

const SECRET = '8gBm/:&EnhH.1/q';

// Builds a reply the way eSewa does, with the amount written as 100.0
function reply(status, signedStatus = status) {
  const names =
    'status,total_amount,transaction_uuid,product_code,signed_field_names';
  const signature = sign(
    `status=${signedStatus},total_amount=100.0,transaction_uuid=abc-1,product_code=EPAYTEST,signed_field_names=${names}`,
    SECRET
  );
  const json = `{"status":"${status}","total_amount":100.0,"transaction_uuid":"abc-1","product_code":"EPAYTEST","signed_field_names":"${names}","signature":"${signature}"}`;
  return Buffer.from(json).toString('base64');
}

test('payment fields are signed', () => {
  const fields = paymentFields({
    total: 100,
    transactionUuid: 'abc-1',
    origin: 'http://localhost:3000',
  });
  assert.equal(
    fields.signature,
    sign(
      'total_amount=100,transaction_uuid=abc-1,product_code=EPAYTEST',
      SECRET
    )
  );
});

test('a genuine reply is accepted', () => {
  assert.equal(readResponse(reply('COMPLETE')).status, 'COMPLETE');
});

test('a tampered reply is rejected', () => {
  assert.equal(readResponse(reply('COMPLETE', 'PENDING')), null);
  assert.equal(readResponse('rubbish'), null);
});
