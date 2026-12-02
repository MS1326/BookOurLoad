import { useState } from 'react'
import { ApiError } from '../api/client.js'
import { acceptQuotation, getLoadQuotations } from '../api/quotations.js'

function LoadOffers({ load, onAccepted }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [acceptingId, setAcceptingId] = useState('')
  const [quotations, setQuotations] = useState([])
  const [hasLoaded, setHasLoaded] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const toggleOffers = async () => {
    const shouldOpen = !isOpen
    setIsOpen(shouldOpen)
    setErrorMessage('')
    if (!shouldOpen || hasLoaded) return

    setIsLoading(true)
    try {
      setQuotations(await getLoadQuotations(load.id))
      setHasLoaded(true)
    } catch (error) {
      console.error('Failed to load quotations:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load quotations.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAccept = async (quotationId) => {
    setAcceptingId(quotationId)
    setErrorMessage('')
    try {
      const booking = await acceptQuotation(quotationId)
      setQuotations((current) => current.map((quotation) => ({
        ...quotation,
        status: quotation.id === quotationId ? 'accepted' : 'rejected',
      })))
      onAccepted(load.id, booking)
    } catch (error) {
      console.error('Failed to accept quotation:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to accept this quotation.')
    } finally {
      setAcceptingId('')
    }
  }

  return (
    <div className="load-offers">
      <button className="load-offers-toggle" type="button" onClick={toggleOffers}>
        {isOpen ? 'Hide offers' : 'Review offers'}
      </button>
      {isOpen && (
        <div className="load-offers-content">
          {isLoading && <p className="load-empty">Loading offers…</p>}
          {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
          {!isLoading && !errorMessage && hasLoaded && quotations.length === 0 && (
            <p className="load-empty">No transporter offers yet.</p>
          )}
          {quotations.map((quotation) => (
            <article className="quotation-card" key={quotation.id}>
              <div>
                <strong>{quotation.businessName}</strong>
                <small>{quotation.truckType.replaceAll('_', ' ')} · {quotation.truckRegistrationNumber}</small>
              </div>
              <strong className="quotation-price">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: quotation.currency }).format(quotation.price)}
              </strong>
              <span className={`quotation-status quotation-status-${quotation.status}`}>{quotation.status}</span>
              {quotation.validUntil && <small>Valid until {new Date(quotation.validUntil).toLocaleString()}</small>}
              {quotation.status === 'pending' && load.status === 'open' && (
                <button
                  type="button"
                  className="quotation-accept"
                  disabled={acceptingId !== ''}
                  onClick={() => handleAccept(quotation.id)}
                >
                  {acceptingId === quotation.id ? 'Accepting…' : 'Accept offer'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default LoadOffers
