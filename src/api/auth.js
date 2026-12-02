import { ApiError, apiRequest } from './client.js'

export function registerAccount(details) {
  return apiRequest('/api/auth/register', { method: 'POST', body: details })
}

export function loginAccount(credentials) {
  return apiRequest('/api/auth/login', { method: 'POST', body: credentials })
}

export async function getCurrentUser() {
  try {
    const response = await apiRequest('/api/auth/me')
    return response.user
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null
    }
    throw error
  }
}

export function logoutAccount() {
  return apiRequest('/api/auth/logout', { method: 'POST' })
}
