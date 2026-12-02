import { apiRequest } from './client.js'

export async function getMyBookings() {
  const response = await apiRequest('/api/bookings')
  return response.bookings
}

export async function getBooking(bookingId) {
  const response = await apiRequest(`/api/bookings/${bookingId}`)
  return response.booking
}
