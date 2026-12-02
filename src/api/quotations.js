import { apiRequest } from './client.js'

export async function createQuotation(loadId, quote) {
  const response = await apiRequest(`/api/loads/${loadId}/quotations`, {
    method: 'POST',
    body: quote,
  })
  return response.quotation
}

export async function getLoadQuotations(loadId) {
  const response = await apiRequest(`/api/loads/${loadId}/quotations`)
  return response.quotations
}

export async function acceptQuotation(quotationId) {
  const response = await apiRequest(`/api/quotations/${quotationId}/accept`, {
    method: 'POST',
    body: {},
  })
  return response.booking
}
