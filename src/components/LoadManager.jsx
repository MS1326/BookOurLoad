import { useEffect, useState } from 'react'
import { ApiError } from '../api/client.js'
import { createLoad, getMyLoads, searchLoads } from '../api/loads.js'
import { createQuotation } from '../api/quotations.js'
import LoadOffers from './LoadOffers.jsx'
import './LoadManager.css'

const truckTypeLabels = {
  dry_van: 'Dry van',
  flatbed: 'Flatbed',
  refrigerated: 'Refrigerated',
  box_truck: 'Box truck',
}

function formatPickupDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function LoadCard({ load, shipper = false, children }) {
  return (
    <article className="load-card">
      <div className="load-card-route">
        <strong>{load.pickupCity}, {load.pickupState}</strong>
        <span aria-hidden="true">→</span>
        <strong>{load.deliveryCity}, {load.deliveryState}</strong>
      </div>
      <div className="load-card-details">
        <span>{truckTypeLabels[load.requiredTruckType] ?? load.requiredTruckType}</span>
        <span>{load.weightKg.toLocaleString()} kg</span>
        {load.palletCount && <span>{load.palletCount} pallets</span>}
        {shipper && <span className={`load-status load-status-${load.status}`}>{load.status}</span>}
      </div>
      <p>{load.cargoDescription}</p>
      <small>Pickup {formatPickupDate(load.pickupAt)}</small>
      {children}
    </article>
  )
}

function QuoteForm({ load, trucks, onCreateQuotation }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasQuoted, setHasQuoted] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const matchingTrucks = trucks.filter((truck) => (
    truck.status === 'available'
    && truck.truckType === load.requiredTruckType
    && truck.capacityKg >= load.weightKg
  ))

  if (load.quotation) {
    return (
      <p className="load-message load-message-success" role="status">
        Your offer is {load.quotation.status}: {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(load.quotation.price)}.
      </p>
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    setErrorMessage('')
    setIsSubmitting(true)

    try {
      await onCreateQuotation(load.id, {
        truckId: values.truckId,
        price: Number(values.price),
        validUntil: values.validUntil ? new Date(values.validUntil).toISOString() : null,
      })
      setHasQuoted(true)
      form.reset()
    } catch (error) {
      console.error('Failed to send quotation:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to send quotation.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (matchingTrucks.length === 0) {
    return <p className="load-next-step">Add an available {truckTypeLabels[load.requiredTruckType]} with enough capacity to quote.</p>
  }

  if (hasQuoted) {
    return <p className="load-message load-message-success" role="status">Your offer was sent to the shipper.</p>
  }

  return (
    <form className="quote-form" onSubmit={handleSubmit}>
      <label>
        Select truck
        <select name="truckId" required>
          {matchingTrucks.map((truck) => (
            <option value={truck.id} key={truck.id}>
              {truck.registrationNumber} · {truck.capacityKg.toLocaleString()} kg
            </option>
          ))}
        </select>
      </label>
      <label>
        Quote (USD)
        <input name="price" type="number" min="0.01" max="100000000" step="0.01" required />
      </label>
      <label>
        Offer valid until (optional)
        <input name="validUntil" type="datetime-local" />
      </label>
      {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
      <button className="search-button quote-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Sending…' : 'Send quotation'}
      </button>
    </form>
  )
}

function LoadManager({
  role,
  trucks = [],
  onCreateQuotation = createQuotation,
  onBookingCreated = () => {},
}) {
  const [loads, setLoads] = useState([])
  const [isLoading, setIsLoading] = useState(role === 'shipper')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (role !== 'shipper') return undefined

    let isCurrent = true
    getMyLoads()
      .then((myLoads) => {
        if (isCurrent) setLoads(myLoads)
      })
      .catch((error) => {
        console.error('Failed to load your shipments:', error)
        if (isCurrent) {
          setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load your shipments.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [role])

  const handleCreateLoad = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    const load = {
      ...values,
      pickupAt: new Date(values.pickupAt).toISOString(),
      deliveryDeadline: values.deliveryDeadline ? new Date(values.deliveryDeadline).toISOString() : null,
      weightKg: Number(values.weightKg),
      palletCount: values.palletCount ? Number(values.palletCount) : null,
    }

    try {
      const createdLoad = await createLoad(load)
      setLoads((currentLoads) => [createdLoad, ...currentLoads].slice(0, 50))
      setSuccessMessage('Load created and added to your shipments.')
      form.reset()
    } catch (error) {
      console.error('Failed to create load:', error)
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Unable to create the load. Check the API connection.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSearch = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)

    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      setLoads(await searchLoads(values))
      setHasSearched(true)
    } catch (error) {
      console.error('Failed to search loads:', error)
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Unable to search loads. Check the API connection.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const markLoadBooked = (loadId) => {
    setLoads((currentLoads) => currentLoads.map((load) => (
      load.id === loadId ? { ...load, status: 'booked' } : load
    )))
  }

  if (role === 'shipper') {
    return (
      <div className="booking-card load-manager">
        <div className="booking-heading">
          <div>
            <span className="section-kicker">SHIP A LOAD</span>
            <h2>Create a shipment</h2>
            <p>Enter your route and cargo details to find a transporter.</p>
          </div>
          <span className="booking-illustration" aria-hidden="true">＋</span>
        </div>

        <form className="load-form" onSubmit={handleCreateLoad}>
          <label>
            Pickup address
            <input name="pickupAddress" autoComplete="street-address" maxLength={300} required />
          </label>
          <label>
            Pickup city
            <input name="pickupCity" autoComplete="address-level2" maxLength={100} required />
          </label>
          <label>
            Pickup state
            <input name="pickupState" autoComplete="address-level1" maxLength={100} required />
          </label>
          <label>
            Pickup ZIP / postal code
            <input name="pickupPostalCode" autoComplete="postal-code" maxLength={20} />
          </label>
          <label>
            Delivery address
            <input name="deliveryAddress" maxLength={300} required />
          </label>
          <label>
            Delivery city
            <input name="deliveryCity" maxLength={100} required />
          </label>
          <label>
            Delivery state
            <input name="deliveryState" maxLength={100} required />
          </label>
          <label>
            Delivery ZIP / postal code
            <input name="deliveryPostalCode" maxLength={20} />
          </label>
          <label>
            Pickup date and time
            <input name="pickupAt" type="datetime-local" required />
          </label>
          <label>
            Delivery deadline (optional)
            <input name="deliveryDeadline" type="datetime-local" />
          </label>
          <label className="load-form-wide">
            Cargo description
            <textarea name="cargoDescription" rows="2" maxLength={2000} required />
          </label>
          <label>
            Truck type needed
            <select name="requiredTruckType" defaultValue="dry_van" required>
              <option value="dry_van">Dry van</option>
              <option value="flatbed">Flatbed</option>
              <option value="refrigerated">Refrigerated</option>
              <option value="box_truck">Box truck</option>
            </select>
          </label>
          <label>
            Weight (kg)
            <input name="weightKg" type="number" min="0.01" max="100000" step="0.01" required />
          </label>
          <label>
            Pallets (optional)
            <input name="palletCount" type="number" min="1" max="10000" step="1" />
          </label>
          {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
          {successMessage && <p className="load-message load-message-success" role="status">{successMessage}</p>}
          <button className="search-button load-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create load'}
          </button>
        </form>

        <div className="load-list-section">
          <div className="load-list-heading">
            <h3>Your recent loads</h3>
            <span>{loads.length}</span>
          </div>
          {isLoading ? <p className="load-empty">Loading your loads…</p> : null}
          {!isLoading && loads.length === 0 ? <p className="load-empty">Your created loads will appear here.</p> : null}
          {loads.map((load) => (
            <LoadCard key={load.id} load={load} shipper>
              <LoadOffers
                load={load}
                onAccepted={(loadId, booking) => {
                  markLoadBooked(loadId)
                  onBookingCreated(booking)
                }}
              />
            </LoadCard>
          ))}
        </div>
      </div>
    )
  }

  if (role === 'transporter') {
    return (
      <div className="booking-card load-manager">
        <div className="booking-heading">
          <div>
            <span className="section-kicker">FIND A LOAD</span>
            <h2>Search available routes</h2>
            <p>Find open loads by pickup and delivery route.</p>
          </div>
          <span className="booking-illustration" aria-hidden="true">⌕</span>
        </div>

        <form className="load-search-form" onSubmit={handleSearch}>
          <label>
            Pickup city, state or ZIP
            <input name="pickup" minLength={2} maxLength={120} placeholder="e.g. Chicago, IL" required />
          </label>
          <label>
            Delivery city, state or ZIP
            <input name="delivery" minLength={2} maxLength={120} placeholder="e.g. Nashville, TN" required />
          </label>
          <button className="search-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Searching…' : 'Search loads'}
          </button>
        </form>

        {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
        {hasSearched && loads.length === 0 && !errorMessage && (
          <p className="load-empty" role="status">No open loads match that route yet.</p>
        )}
        {loads.length > 0 && (
          <div className="load-list-section" aria-live="polite">
            <div className="load-list-heading">
              <h3>Matching loads</h3>
              <span>{loads.length}</span>
            </div>
            {loads.map((load) => (
              <LoadCard key={load.id} load={load}>
                <QuoteForm load={load} trucks={trucks} onCreateQuotation={onCreateQuotation} />
              </LoadCard>
            ))}
          </div>
        )}
        <p className="load-next-step">Select the required equipment here; truck offers and quotations come next.</p>
      </div>
    )
  }

  return (
    <div className="booking-card load-manager">
      <span className="section-kicker">LOAD MANAGEMENT</span>
      <h2>Admin workspace</h2>
      <p>Load creation and route search are available to shipper and transporter accounts.</p>
    </div>
  )
}

export default LoadManager
