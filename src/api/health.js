import { apiRequest } from './client.js'

export async function getApiHealth() {
  const health = await apiRequest('/api/health')
  if (health.status !== 'ok') {
    throw new Error('API returned an unexpected health response')
  }

  return health
}
