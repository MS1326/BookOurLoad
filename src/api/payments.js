import { apiRequest } from './client.js'

export async function submitPayment(paymentId, transactionReference) {
  const response = await apiRequest(`/api/payments/${paymentId}/submit`, {
    method: 'POST',
    body: { transactionReference },
  })
  return response.payment
}
