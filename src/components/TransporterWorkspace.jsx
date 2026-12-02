import { useEffect, useState } from 'react'
import { ApiError } from '../api/client.js'
import { createTruck, getMyTrucks, getTransporterProfile, updateTransporterProfile, updateTruckStatus } from '../api/transporters.js'
import LoadManager from './LoadManager.jsx'
import './TransporterWorkspace.css'

function TransporterWorkspace() {
  const [activeTab, setActiveTab] = useState('loads')
  const [profile, setProfile] = useState(null)
  const [trucks, setTrucks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let isCurrent = true
    Promise.all([getTransporterProfile(), getMyTrucks()])
      .then(([nextProfile, nextTrucks]) => {
        if (!isCurrent) return
        setProfile(nextProfile)
        setTrucks(nextTrucks)
      })
      .catch((error) => {
        console.error('Failed to load transporter workspace:', error)
        if (isCurrent) {
          setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load transporter details.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })
    return () => {
      isCurrent = false
    }
  }, [])

  const handleProfileChange = (event) => {
    setProfile((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSaving(true)
    try {
      const updatedProfile = await updateTransporterProfile({
        businessName: profile.businessName,
        mcNumber: profile.mcNumber,
        dotNumber: profile.dotNumber,
      })
      setProfile(updatedProfile)
      setSuccessMessage('Transporter profile saved.')
    } catch (error) {
      console.error('Failed to save transporter profile:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to save transporter profile.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleTruckSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSaving(true)
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    try {
      const truck = await createTruck({ ...values, capacityKg: Number(values.capacityKg) })
      setTrucks((current) => [truck, ...current])
      setSuccessMessage('Truck added to your fleet.')
      form.reset()
    } catch (error) {
      console.error('Failed to add truck:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to add truck.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleTruckStatus = async (truckId, status) => {
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const updatedTruck = await updateTruckStatus(truckId, status)
      setTrucks((current) => current.map((truck) => (
        truck.id === truckId ? updatedTruck : truck
      )))
    } catch (error) {
      console.error('Failed to update truck status:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to update truck status.')
    }
  }

  return (
    <div className="transporter-workspace">
      <div className="transporter-tabs" role="tablist" aria-label="Transporter workspace">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'loads'}
          className={activeTab === 'loads' ? 'selected' : ''}
          onClick={() => setActiveTab('loads')}
        >
          Find loads
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fleet'}
          className={activeTab === 'fleet' ? 'selected' : ''}
          onClick={() => setActiveTab('fleet')}
        >
          Profile & fleet
        </button>
      </div>

      {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
      {isLoading && <div className="booking-card"><p className="load-empty">Loading transporter profile and fleet…</p></div>}

      {!isLoading && activeTab === 'loads' && (
        <LoadManager role="transporter" trucks={trucks} />
      )}

      {!isLoading && activeTab === 'fleet' && profile && (
        <div className="booking-card fleet-card">
          <div className="booking-heading">
            <div>
              <span className="section-kicker">TRANSPORTER ACCOUNT</span>
              <h2>Profile & fleet</h2>
              <p>Profile verification status: <strong className={`profile-status profile-status-${profile.status}`}>{profile.status}</strong></p>
            </div>
          </div>

          <form className="load-form transporter-profile-form" onSubmit={handleProfileSubmit}>
            <label>
              Business name
              <input
                name="businessName"
                value={profile.businessName}
                onChange={handleProfileChange}
                minLength={2}
                maxLength={120}
                required
              />
            </label>
            <label>
              MC number (optional)
              <input name="mcNumber" value={profile.mcNumber ?? ''} onChange={handleProfileChange} maxLength={30} />
            </label>
            <label>
              DOT number (optional)
              <input name="dotNumber" value={profile.dotNumber ?? ''} onChange={handleProfileChange} maxLength={30} />
            </label>
            <button className="search-button load-submit" type="submit" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save profile'}
            </button>
          </form>

          <div className="load-list-section">
            <div className="load-list-heading">
              <h3>Your trucks</h3>
              <span>{trucks.length}</span>
            </div>
            <form className="truck-form" onSubmit={handleTruckSubmit}>
              <label>
                Registration number
                <input name="registrationNumber" minLength={2} maxLength={30} required />
              </label>
              <label>
                Truck type
                <select name="truckType" defaultValue="dry_van" required>
                  <option value="dry_van">Dry van</option>
                  <option value="flatbed">Flatbed</option>
                  <option value="refrigerated">Refrigerated</option>
                  <option value="box_truck">Box truck</option>
                </select>
              </label>
              <label>
                Capacity (kg)
                <input name="capacityKg" type="number" min="0.01" max="100000" step="0.01" required />
              </label>
              <button className="search-button" type="submit" disabled={isSaving}>
                Add truck
              </button>
            </form>

            {trucks.length === 0 && <p className="load-empty">Add a truck to send quotations on matching loads.</p>}
            {trucks.map((truck) => (
              <article className="fleet-truck" key={truck.id}>
                <div>
                  <strong>{truck.registrationNumber}</strong>
                  <small>{truck.truckType.replaceAll('_', ' ')} · {truck.capacityKg.toLocaleString()} kg</small>
                </div>
                {truck.status === 'in_use'
                  ? <span className="fleet-truck-status">{truck.status.replaceAll('_', ' ')}</span>
                  : (
                    <label className="fleet-truck-select">
                      Status
                      <select value={truck.status} onChange={(event) => handleTruckStatus(truck.id, event.target.value)}>
                        <option value="available">Available</option>
                        <option value="maintenance">Maintenance</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </label>
                  )}
              </article>
            ))}
          </div>
          {successMessage && <p className="load-message load-message-success" role="status">{successMessage}</p>}
        </div>
      )}
    </div>
  )
}

export default TransporterWorkspace
