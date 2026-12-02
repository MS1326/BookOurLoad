import { useEffect, useState } from 'react'
import { ApiError } from '../api/client.js'
import { getMyBookings } from '../api/bookings.js'
import { submitPayment } from '../api/payments.js'
import { recordTripEvent } from '../api/trips.js'
import './BookingManager.css'

const paymentQrImageUrl = import.meta.env.VITE_PAYMENT_QR_IMAGE_URL

const nextStatuses = {
  scheduled: ['awaiting_pickup'],
  awaiting_pickup: ['in_transit'],
  in_transit: ['delivered'],
  delivered: [],
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function statusLabel(status) {
  return status.replaceAll('_', ' ')
}

function PaymentPanel({ payment, onSubmitted }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [qrFailed, setQrFailed] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const canSubmit = payment.status === 'pending' || payment.status === 'rejected'

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)
    const form = event.currentTarget
    const transactionReference = new FormData(form).get('transactionReference')
    try {
      await submitPayment(payment.id, transactionReference)
      form.reset()
      await onSubmitted()
    } catch (error) {
      console.error('Failed to submit payment reference:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to submit your payment reference.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="payment-panel" aria-label="Booking payment">
      <div className="payment-panel-heading">
        <div>
          <span className="section-kicker">MANUAL QR PAYMENT</span>
          <h4>{new Intl.NumberFormat('en-US', { style: 'currency', currency: payment.currency }).format(payment.amount)}</h4>
        </div>
        <span className={`payment-status payment-status-${payment.status}`}>{payment.status}</span>
      </div>
      {canSubmit && payment.reviewNote && <p className="payment-review-note">{payment.reviewNote}</p>}
      {payment.status === 'confirmed' && <p className="load-message load-message-success">An administrator confirmed this payment.</p>}
      {payment.status === 'submitted' && (
        <p className="load-message">Reference <strong>{payment.transactionReference}</strong> submitted for administrator review.</p>
      )}
      {canSubmit && (
        <>
          {paymentQrImageUrl && !qrFailed
            ? <img className="payment-qr-image" src={paymentQrImageUrl} alt="Merchant payment QR code" onError={() => setQrFailed(true)} />
            : <p className="payment-qr-missing" role="status">Merchant QR is not configured. Add the QR image and set VITE_PAYMENT_QR_IMAGE_URL in the frontend environment.</p>}
          {paymentQrImageUrl && !qrFailed && (
            <form className="payment-reference-form" onSubmit={handleSubmit}>
              <label>
                Bank/payment transaction reference
                <input name="transactionReference" minLength={3} maxLength={120} required />
              </label>
              <small>After paying the exact amount, submit the reference. An admin will verify it manually.</small>
              {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
              <button type="submit" className="search-button" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting…' : 'I’ve paid'}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  )
}

function BookingCard({ booking, role, onUpdated }) {
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const trip = booking.trip

  const handleTrackingSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSaving(true)

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    const update = {
      locationLabel: values.locationLabel,
      notes: values.notes,
    }
    if (values.status) update.status = values.status
    if (values.latitude) update.latitude = Number(values.latitude)
    if (values.longitude) update.longitude = Number(values.longitude)

    try {
      await recordTripEvent(trip.id, update)
      setSuccessMessage('Trip update recorded.')
      form.reset()
      await onUpdated()
    } catch (error) {
      console.error('Failed to record trip update:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to record the trip update.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <article className="booking-card booking-record">
      <div className="booking-record-heading">
        <div>
          <span className="section-kicker">BOOKING {booking.status.toUpperCase()}</span>
          <h3>{booking.load.pickupCity}, {booking.load.pickupState} <span aria-hidden="true">→</span> {booking.load.deliveryCity}, {booking.load.deliveryState}</h3>
          <small>Confirmed {formatDate(booking.confirmedAt)}</small>
        </div>
        <span className={`trip-status trip-status-${trip?.status ?? 'scheduled'}`}>
          {statusLabel(trip?.status ?? 'trip pending')}
        </span>
      </div>

      <div className="booking-record-details">
        <div><span>Pickup</span><strong>{booking.load.pickupAddress}</strong><small>{formatDate(booking.load.pickupAt)}</small></div>
        <div><span>Delivery</span><strong>{booking.load.deliveryAddress}</strong>{booking.load.deliveryDeadline && <small>Deadline {formatDate(booking.load.deliveryDeadline)}</small>}</div>
        <div><span>Shipment</span><strong>{booking.load.cargoDescription}</strong><small>{booking.load.weightKg.toLocaleString()} kg · {booking.load.requiredTruckType.replaceAll('_', ' ')}</small></div>
        <div><span>{role === 'shipper' ? 'Transporter' : 'Shipper'}</span><strong>{role === 'shipper' ? booking.transporterName : booking.shipperName}</strong><small>Truck {booking.truckRegistrationNumber}</small></div>
        <div><span>Agreed rate</span><strong>{new Intl.NumberFormat('en-US', { style: 'currency', currency: booking.currency }).format(booking.price)}</strong><small>Booking {booking.id.slice(0, 8)}</small></div>
      </div>

      {role === 'shipper' && booking.payment && (
        <PaymentPanel payment={booking.payment} onSubmitted={onUpdated} />
      )}
      {role === 'shipper' && !booking.payment && (
        <p className="load-message load-message-error">
          Payment details are unavailable. Apply the payments and notifications migration in TablePlus.
        </p>
      )}

      {!trip && (
        <p className="load-message load-message-error">
          Trip tracking is not available for this booking yet. Apply the trip backfill migration in TablePlus.
        </p>
      )}

      {trip && (
        <div className="tracking-section">
          <div className="tracking-heading">
            <h4>Trip timeline</h4>
            <span>{trip.events.length} update{trip.events.length === 1 ? '' : 's'}</span>
          </div>
          {trip.events.length === 0
            ? <p className="load-empty">No trip updates have been recorded.</p>
            : (
              <ol className="tracking-timeline">
                {trip.events.map((tripEvent) => (
                  <li key={tripEvent.id}>
                    <span className="timeline-dot" />
                    <div className="timeline-copy">
                      <strong>{statusLabel(tripEvent.status)}</strong>
                      <small>{formatDate(tripEvent.recordedAt)}</small>
                      {tripEvent.locationLabel && <span>{tripEvent.locationLabel}</span>}
                      {tripEvent.latitude != null && tripEvent.longitude != null && (
                        <small>Coordinates: {Number(tripEvent.latitude).toFixed(5)}, {Number(tripEvent.longitude).toFixed(5)}</small>
                      )}
                      {tripEvent.notes && <p>{tripEvent.notes}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
        </div>
      )}

      {role === 'transporter' && trip && nextStatuses[trip.status]?.length > 0 && (
        <form className="tracking-form" onSubmit={handleTrackingSubmit}>
          <h4>Post a tracking update</h4>
          <label>
            Trip status
            <select name="status" defaultValue="">
              <option value="">No status change</option>
              {nextStatuses[trip.status].map((status) => (
                <option value={status} key={status}>{statusLabel(status)}</option>
              ))}
            </select>
          </label>
          <label>
            Location
            <input name="locationLabel" maxLength={200} placeholder="City, checkpoint, or facility" />
          </label>
          <label>
            Latitude (optional)
            <input name="latitude" type="number" min="-90" max="90" step="any" />
          </label>
          <label>
            Longitude (optional)
            <input name="longitude" type="number" min="-180" max="180" step="any" />
          </label>
          <label className="tracking-form-wide">
            Notes
            <textarea name="notes" rows="2" maxLength={1000} placeholder="Share a brief shipment update" />
          </label>
          {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
          {successMessage && <p className="load-message load-message-success" role="status">{successMessage}</p>}
          <button type="submit" className="search-button" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Post update'}
          </button>
        </form>
      )}
    </article>
  )
}

function BookingManager({ role, refreshKey = 0 }) {
  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  const refreshBookings = async () => {
    setErrorMessage('')
    try {
      setBookings(await getMyBookings())
    } catch (error) {
      console.error('Failed to load bookings:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load bookings.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let isCurrent = true
    getMyBookings()
      .then((result) => {
        if (isCurrent) setBookings(result)
      })
      .catch((error) => {
        console.error('Failed to load bookings:', error)
        if (isCurrent) {
          setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load bookings.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })
    return () => {
      isCurrent = false
    }
  }, [refreshKey])

  return (
    <section className="bookings-section" id="bookings">
      <div className="bookings-section-heading">
        <div>
          <span className="section-kicker">SHIPMENT ACTIVITY</span>
          <h2>My bookings & tracking</h2>
          <p>Review confirmed shipment details and follow each trip update.</p>
        </div>
        <span className="booking-count">{bookings.length}</span>
      </div>
      {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
      {isLoading && <p className="load-empty">Loading your bookings…</p>}
      {!isLoading && !errorMessage && bookings.length === 0 && (
        <p className="load-empty">Confirmed bookings will appear here.</p>
      )}
      {bookings.map((booking) => (
        <BookingCard booking={booking} role={role} onUpdated={refreshBookings} key={booking.id} />
      ))}
    </section>
  )
}

export default BookingManager
