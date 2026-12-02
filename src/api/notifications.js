import { apiRequest } from './client.js'

export async function getNotifications() {
  return apiRequest('/api/notifications')
}

export async function markNotificationRead(notificationId) {
  const response = await apiRequest(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
    body: {},
  })
  return response.notification
}
