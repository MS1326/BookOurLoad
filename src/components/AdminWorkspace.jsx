import { useEffect, useState } from 'react'
import { ApiError } from '../api/client.js'
import {
  getAdminBookings,
  getAdminLoads,
  getAdminPayments,
  getAdminSummary,
  getAdminTransporters,
  getAdminUsers,
  reviewAdminPayment,
  updateAdminTransporterStatus,
} from '../api/admin.js'
import './AdminWorkspace.css'

const summaryMetrics = [
  { key: 'total_users', label: 'Total users', tone: 'green' },
  { key: 'pending_verifications', label: 'Pending reviews', tone: 'orange' },
  { key: 'total_loads', label: 'Total loads', tone: 'blue' },
  { key: 'active_trips', label: 'Active trips', tone: 'purple' },
  { key: 'active_bookings', label: 'Confirmed bookings', tone: 'green' },
  { key: 'submitted_payments', label: 'Payments to review', tone: 'orange' },
  { key: 'delivered_trips', label: 'Delivered trips', tone: 'blue' },
]

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value))
}

function formatCurrency(value, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value)
}

function AdminWorkspace() {
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [loads, setLoads] = useState([])
  const [bookings, setBookings] = useState([])
  const [payments, setPayments] = useState([])
  const [transporters, setTransporters] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [savingProfileId, setSavingProfileId] = useState('')
  const [reviewingPaymentId, setReviewingPaymentId] = useState('')
  const [paymentReviewNotes, setPaymentReviewNotes] = useState({})

  useEffect(() => {
    let isCurrent = true
    Promise.all([
      getAdminSummary(),
      getAdminUsers(),
      getAdminLoads(),
      getAdminBookings(),
      getAdminTransporters(),
      getAdminPayments(),
    ])
      .then(([nextSummary, nextUsers, nextLoads, nextBookings, nextTransporters, nextPayments]) => {
        if (!isCurrent) return
        setSummary(nextSummary)
        setUsers(nextUsers)
        setLoads(nextLoads)
        setBookings(nextBookings)
        setTransporters(nextTransporters)
        setPayments(nextPayments)
      })
      .catch((error) => {
        console.error('Failed to load admin dashboard:', error)
        if (isCurrent) {
          setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load admin data.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })
    return () => {
      isCurrent = false
    }
  }, [])

  const handleUserSearch = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    try {
      setUsers(await getAdminUsers(search.trim()))
    } catch (error) {
      console.error('Failed to search admin users:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to search users.')
    }
  }

  const handleTransporterStatus = async (profileId, status) => {
    setErrorMessage('')
    setSavingProfileId(profileId)
    const previousStatus = transporters.find((item) => item.id === profileId)?.status
    try {
      const updatedProfile = await updateAdminTransporterStatus(profileId, status)
      setTransporters((current) => current.map((transporter) => (
        transporter.id === profileId
          ? { ...transporter, status: updatedProfile.status }
          : transporter
      )))
      if (summary && previousStatus !== status) {
        setSummary((current) => ({
          ...current,
          pending_verifications: Math.max(
            0,
            current.pending_verifications
              + (status === 'pending' ? 1 : 0)
              - (previousStatus === 'pending' ? 1 : 0),
          ),
        }))
      }
    } catch (error) {
      console.error('Failed to update transporter status:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to update transporter status.')
    } finally {
      setSavingProfileId('')
    }
  }

  const handlePaymentReview = async (paymentId, status) => {
    setErrorMessage('')
    setReviewingPaymentId(paymentId)
    try {
      const updatedPayment = await reviewAdminPayment(
        paymentId,
        status,
        paymentReviewNotes[paymentId] ?? '',
      )
      setPayments((current) => current.map((payment) => (
        payment.id === paymentId
          ? {
              ...payment,
              status: updatedPayment.status,
              reviewNote: updatedPayment.reviewNote,
            }
          : payment
      )))
      setSummary((current) => current && ({
        ...current,
        submitted_payments: Math.max(0, current.submitted_payments - 1),
        confirmed_payments: current.confirmed_payments + (status === 'confirmed' ? 1 : 0),
      }))
    } catch (error) {
      console.error('Failed to review payment:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to review this payment.')
    } finally {
      setReviewingPaymentId('')
    }
  }

  return (
    <div className="admin-workspace">
      {errorMessage && <p className="load-message load-message-error admin-alert" role="alert">{errorMessage}</p>}
      {isLoading && <p className="load-empty" role="status">Loading platform data…</p>}

      <section className="admin-section" id="admin-analytics" aria-labelledby="admin-title">
        <div className="admin-section-heading">
          <div>
            <span className="section-kicker">PLATFORM OVERVIEW</span>
            <h2 id="admin-title">Admin dashboard</h2>
            <p>Current account, load, booking, and trip totals.</p>
          </div>
        </div>
        <div className="admin-metrics">
          {summaryMetrics.map((metric) => (
            <article className="admin-metric-card" key={metric.key}>
              <span className={`admin-metric-icon admin-metric-${metric.tone}`} aria-hidden="true" />
              <span className="admin-metric-label">{metric.label}</span>
              <strong>{summary ? summary[metric.key].toLocaleString() : '—'}</strong>
            </article>
          ))}
        </div>
        {summary && (
          <div className="admin-status-summary">
            <span>{summary.shipper_count.toLocaleString()} shippers</span>
            <span>{summary.transporter_count.toLocaleString()} transporters</span>
            <span>{summary.open_loads.toLocaleString()} open loads</span>
            <span>{summary.booked_loads.toLocaleString()} booked loads</span>
            <span>{summary.completed_loads.toLocaleString()} completed loads</span>
            <span>{summary.total_bookings.toLocaleString()} total bookings</span>
          </div>
        )}
      </section>

      <section className="admin-section" id="admin-loads" aria-labelledby="admin-loads-title">
        <div className="admin-section-heading">
          <div>
            <span className="section-kicker">SHIPPER REQUESTS</span>
            <h2 id="admin-loads-title">Loads</h2>
            <p>All load requests, including their current status and pickup details.</p>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-loads-table">
            <thead><tr><th>Route</th><th>Shipper</th><th>Cargo</th><th>Equipment / weight</th><th>Status</th><th>Pickup</th></tr></thead>
            <tbody>
              {loads.map((load) => (
                <tr key={load.id}>
                  <td>{load.pickupCity}, {load.pickupState} <span aria-hidden="true">→</span> {load.deliveryCity}, {load.deliveryState}</td>
                  <td>{load.shipperName}<small>{load.shipperEmail}</small></td>
                  <td>{load.cargoDescription}</td>
                  <td>
                    {load.requiredTruckType.replaceAll('_', ' ')}
                    <small>{load.weightKg.toLocaleString()} kg{load.palletCount ? ` · ${load.palletCount} pallets` : ''}</small>
                  </td>
                  <td><span className={`admin-role admin-role-${load.status}`}>{load.status}</span></td>
                  <td>{formatDate(load.pickupAt)}</td>
                </tr>
              ))}
              {!isLoading && !errorMessage && loads.length === 0 && <tr><td colSpan="6">No loads yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="admin-table-note">Showing up to 100 most recently created loads.</p>
      </section>

      <section className="admin-section" id="admin-users" aria-labelledby="admin-users-title">
        <div className="admin-section-heading">
          <div>
            <span className="section-kicker">ACCOUNT DIRECTORY</span>
            <h2 id="admin-users-title">Users</h2>
          </div>
          <form className="admin-search-form" onSubmit={handleUserSearch}>
            <label className="visually-hidden" htmlFor="admin-user-search">Search users by name or email</label>
            <input
              id="admin-user-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name or email"
              maxLength={100}
            />
            <button type="submit" className="search-button">Search</button>
          </form>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-users-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.fullName}</td>
                  <td>{user.email}</td>
                  <td><span className={`admin-role admin-role-${user.role}`}>{user.role}</span></td>
                  <td>{formatDate(user.createdAt)}</td>
                </tr>
              ))}
              {!isLoading && !errorMessage && users.length === 0 && <tr><td colSpan="4">No users match that search.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="admin-table-note">Showing up to 100 most recently registered accounts.</p>
      </section>

      <section className="admin-section" id="admin-bookings" aria-labelledby="admin-bookings-title">
        <div className="admin-section-heading">
          <div>
            <span className="section-kicker">SHIPMENT ACTIVITY</span>
            <h2 id="admin-bookings-title">Bookings</h2>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-bookings-table">
            <thead><tr><th>Route</th><th>Shipper</th><th>Transporter / truck</th><th>Rate</th><th>Trip</th><th>Confirmed</th></tr></thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.pickupCity}, {booking.pickupState} <span aria-hidden="true">→</span> {booking.deliveryCity}, {booking.deliveryState}</td>
                  <td>{booking.shipperName}<small>{booking.shipperEmail}</small></td>
                  <td>{booking.transporterName}<small>{booking.truckRegistrationNumber}</small></td>
                  <td>{formatCurrency(booking.price, booking.currency)}</td>
                  <td><span className={`admin-role admin-role-${booking.tripStatus ?? 'unknown'}`}>{(booking.tripStatus ?? 'untracked').replaceAll('_', ' ')}</span></td>
                  <td>{formatDate(booking.confirmedAt)}</td>
                </tr>
              ))}
              {!isLoading && !errorMessage && bookings.length === 0 && <tr><td colSpan="6">No bookings yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="admin-table-note">Showing up to 100 most recently confirmed bookings.</p>
      </section>

      <section className="admin-section" id="admin-payments" aria-labelledby="admin-payments-title">
        <div className="admin-section-heading">
          <div>
            <span className="section-kicker">MANUAL PAYMENT REVIEW</span>
            <h2 id="admin-payments-title">Payments</h2>
            <p>Compare submitted transaction references with the merchant account before confirming.</p>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-payments-table">
            <thead><tr><th>Booking / route</th><th>Shipper</th><th>Amount</th><th>Transaction reference</th><th>Status / review</th></tr></thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.bookingId.slice(0, 8)}<small>{payment.pickupCity}, {payment.pickupState} → {payment.deliveryCity}, {payment.deliveryState}</small></td>
                  <td>{payment.shipperName}<small>{payment.shipperEmail}</small></td>
                  <td>{formatCurrency(payment.amount, payment.currency)}</td>
                  <td>{payment.transactionReference || 'Not submitted'}</td>
                  <td>
                    {payment.status === 'submitted'
                      ? (
                        <div className="admin-payment-review">
                          <label className="visually-hidden" htmlFor={`payment-review-${payment.id}`}>
                            Optional review note for payment {payment.id.slice(0, 8)}
                          </label>
                          <input
                            id={`payment-review-${payment.id}`}
                            value={paymentReviewNotes[payment.id] ?? ''}
                            onChange={(event) => setPaymentReviewNotes((current) => ({
                              ...current,
                              [payment.id]: event.target.value,
                            }))}
                            maxLength={500}
                            placeholder="Optional note"
                          />
                          <div className="admin-payment-actions">
                            <button
                              type="button"
                              className="admin-payment-confirm"
                              disabled={reviewingPaymentId === payment.id}
                              onClick={() => handlePaymentReview(payment.id, 'confirmed')}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="admin-payment-reject"
                              disabled={reviewingPaymentId === payment.id}
                              onClick={() => handlePaymentReview(payment.id, 'rejected')}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )
                      : <span className={`payment-status payment-status-${payment.status}`}>{payment.status}</span>}
                  </td>
                </tr>
              ))}
              {!isLoading && !errorMessage && payments.length === 0 && <tr><td colSpan="5">No payments to review.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="admin-table-note">Submitted references require manual verification against the merchant account.</p>
      </section>

      <section className="admin-section" id="admin-transporters" aria-labelledby="admin-transporters-title">
        <div className="admin-section-heading">
          <div>
            <span className="section-kicker">CARRIER OVERSIGHT</span>
            <h2 id="admin-transporters-title">Transporters</h2>
            <p>Review carrier information and verification status. Suspended carriers cannot submit new quotes.</p>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-transporters-table">
            <thead><tr><th>Business / contact</th><th>Carrier IDs</th><th>Fleet</th><th>Bookings</th><th>Verification</th></tr></thead>
            <tbody>
              {transporters.map((transporter) => (
                <tr key={transporter.id}>
                  <td>{transporter.businessName}<small>{transporter.fullName} · {transporter.email}</small></td>
                  <td>MC {transporter.mcNumber || '—'}<small>DOT {transporter.dotNumber || '—'}</small></td>
                  <td>{transporter.truckCount} trucks</td>
                  <td>{transporter.activeBookingCount} active · {transporter.totalBookingCount} total</td>
                  <td>
                    <label className="visually-hidden" htmlFor={`transporter-status-${transporter.id}`}>
                      Verification status for {transporter.businessName}
                    </label>
                    <select
                      id={`transporter-status-${transporter.id}`}
                      className={`admin-status-select admin-status-${transporter.status}`}
                      value={transporter.status}
                      disabled={savingProfileId === transporter.id}
                      onChange={(event) => handleTransporterStatus(transporter.id, event.target.value)}
                    >
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </td>
                </tr>
              ))}
              {!isLoading && !errorMessage && transporters.length === 0 && <tr><td colSpan="5">No transporter profiles yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="admin-table-note">Pending profiles are listed first; showing up to 100 transporters.</p>
      </section>
    </div>
  )
}

export default AdminWorkspace
