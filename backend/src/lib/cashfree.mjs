import 'dotenv/config';
import { Cashfree } from 'cashfree-pg';

Cashfree.XClientId = process.env.CASHFREE_CLIENT_ID ?? '';
Cashfree.XClientSecret = process.env.CASHFREE_SECRET ?? '';
Cashfree.XEnvironment =
  process.env.NODE_ENV === 'production' ? Cashfree.Environment.PRODUCTION : Cashfree.Environment.SANDBOX;

export async function createUpiPayout({ beneId, amount, transferId, upi, name, remarks }) {
  if (!process.env.CASHFREE_CLIENT_ID || !process.env.CASHFREE_SECRET) {
    return {
      status: 'MOCK_PENDING',
      reference: transferId,
      beneId,
      amount,
      upi,
      name,
      remarks,
    };
  }

  const response = await fetch('https://payout-gamma.cashfree.com/payout/v1/requestTransfer', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': process.env.CASHFREE_CLIENT_ID,
      'x-client-secret': process.env.CASHFREE_SECRET,
    },
    body: JSON.stringify({
      beneId,
      amount: Number(amount).toFixed(2),
      transferId,
      transferMode: 'upi',
      remarks,
      name,
      vpa: upi,
    }),
  });

  const payload = await response.json();
  if (!response.ok) {
    const message = payload?.message || payload?.status || 'Cashfree payout failed.';
    throw new Error(message);
  }

  return payload;
}
