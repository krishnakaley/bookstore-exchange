// A pretend payment for class demonstrations. No gateway is contacted and no
// money moves. It works only when NEXT_PUBLIC_DEMO_PAYMENT is "true".
export const demoEnabled = () => process.env.NEXT_PUBLIC_DEMO_PAYMENT === 'true';

// The payment fields saved on an order
export function paymentFields(method) {
  if (method !== 'demo') return { paymentMethod: 'cod', paymentStatus: 'unpaid' };
  return {
    paymentMethod: 'demo',
    paymentStatus: 'simulated',
    transactionCode: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
  };
}
