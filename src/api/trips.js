import { apiRequest } from './client.js'

export async function recordTripEvent(tripId, event) {
  const response = await apiRequest(`/api/trips/${tripId}/events`, {
    method: 'POST',
    body: event,
  })
  return response
}
