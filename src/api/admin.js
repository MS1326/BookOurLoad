import { apiRequest } from './client.js'

export async function getAdminSummary() {
  const response = await apiRequest('/api/admin/summary')
  return response.summary
}

export async function getAdminUsers(search = '') {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  const response = await apiRequest(`/api/admin/users${query}`)
  return response.users
}

export async function getAdminLoads() {
  const response = await apiRequest('/api/admin/loads')
  return response.loads
}

export async function getAdminBookings() {
  const response = await apiRequest('/api/admin/bookings')
  return response.bookings
}

export async function getAdminTransporters() {
  const response = await apiRequest('/api/admin/transporters')
  return response.transporters
}

export async function getAdminPayments() {
  const response = await apiRequest('/api/admin/payments')
  return response.payments
}

export async function reviewAdminPayment(paymentId, status, reviewNote = '') {
  const response = await apiRequest(`/api/admin/payments/${paymentId}/review`, {
    method: 'PATCH',
    body: { status, reviewNote },
  })
  return response.payment
}

export async function updateAdminTransporterStatus(profileId, status) {
  const response = await apiRequest(`/api/admin/transporters/${profileId}/status`, {
    method: 'PATCH',
    body: { status },
  })
  return response.transporter
}
