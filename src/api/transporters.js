import { apiRequest } from './client.js'

export async function getTransporterProfile() {
  const response = await apiRequest('/api/transporter/profile')
  return response.profile
}

export async function updateTransporterProfile(profile) {
  const response = await apiRequest('/api/transporter/profile', { method: 'PATCH', body: profile })
  return response.profile
}

export async function getMyTrucks() {
  const response = await apiRequest('/api/transporter/trucks')
  return response.trucks
}

export async function createTruck(truck) {
  const response = await apiRequest('/api/transporter/trucks', { method: 'POST', body: truck })
  return response.truck
}

export async function updateTruckStatus(truckId, status) {
  const response = await apiRequest(`/api/transporter/trucks/${truckId}/status`, {
    method: 'PATCH',
    body: { status },
  })
  return response.truck
}
