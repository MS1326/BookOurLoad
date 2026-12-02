import { useEffect, useState } from 'react'
import { ApiError } from '../api/client.js'
import { getNotifications, markNotificationRead } from '../api/notifications.js'
import './NotificationsMenu.css'

function NotificationsMenu({ role }) {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const refreshNotifications = async () => {
    setErrorMessage('')
    try {
      const response = await getNotifications()
      setNotifications(response.notifications)
      setUnreadCount(response.unreadCount)
    } catch (error) {
      console.error('Failed to load notifications:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load notifications.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let isCurrent = true
    getNotifications()
      .then((response) => {
        if (!isCurrent) return
        setNotifications(response.notifications)
        setUnreadCount(response.unreadCount)
      })
      .catch((error) => {
        console.error('Failed to load notifications:', error)
        if (isCurrent) {
          setErrorMessage(error instanceof ApiError ? error.message : 'Unable to load notifications.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })
    return () => {
      isCurrent = false
    }
  }, [])

  const handleMarkRead = async (notificationId) => {
    setErrorMessage('')
    try {
      await markNotificationRead(notificationId)
      setNotifications((current) => current.map((notification) => (
        notification.id === notificationId
          ? { ...notification, readAt: new Date().toISOString() }
          : notification
      )))
      setUnreadCount((current) => Math.max(0, current - 1))
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
      setErrorMessage(error instanceof ApiError ? error.message : 'Unable to update notification.')
    }
  }

  return (
    <div className="notifications-menu">
      <button
        type="button"
        className="icon-button notification-button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        onClick={() => {
          const opening = !isOpen
          setIsOpen(opening)
          if (opening) refreshNotifications()
        }}
      >
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
        </svg>
        {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {isOpen && (
        <section className="notifications-panel" aria-label="Notifications">
          <div className="notifications-panel-heading">
            <strong>Notifications</strong>
            <span>{unreadCount} unread</span>
          </div>
          {errorMessage && <p className="load-message load-message-error" role="alert">{errorMessage}</p>}
          {isLoading && <p className="load-empty">Loading notifications…</p>}
          {!isLoading && !errorMessage && notifications.length === 0 && (
            <p className="load-empty">You’re all caught up.</p>
          )}
          <div className="notifications-list">
            {notifications.map((notification) => (
              <article
                className={`notification-item ${notification.readAt ? '' : 'notification-item-unread'}`}
                key={notification.id}
              >
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <small>{new Date(notification.createdAt).toLocaleString()}</small>
                  {notification.metadata?.bookingId && (
                    <a href={role === 'admin' ? '#admin-payments' : '#bookings'}>
                      {role === 'admin' ? 'Review payment activity' : 'View booking'}
                    </a>
                  )}
                </div>
                {!notification.readAt && (
                  <button type="button" onClick={() => handleMarkRead(notification.id)}>
                    Mark read
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default NotificationsMenu
