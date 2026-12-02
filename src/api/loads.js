import { apiRequest } from './client.js'

export async function createLoad(load) {
  const response = await apiRequest('/api/loads', { method: 'POST', body: load })
  return response.load
}

export async function getMyLoads() {
  const response = await apiRequest('/api/loads/mine')
  return response.loads
}

export async function searchLoads({ pickup, delivery }) {
  const query = new URLSearchParams({ pickup, delivery })
  const response = await apiRequest(`/api/loads/search?${query}`)
  return response.loads
}
