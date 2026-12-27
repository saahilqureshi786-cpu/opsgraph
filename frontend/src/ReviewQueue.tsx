import { useEffect, useState } from 'react'

type Review = {
  id: number
  email_subject: string
  email_body: string
  status: 'pending' | 'approved' | 'rejected'
  review_note: string | null
  extraction: {
    supplier_name: string | null
    summary: string
    delay_days: number | null
    purchase_order_ids: string[]
    evidence: string[]
  }
  verification: {
    matched_orders: {
      id: string
      part: string
      match_status: string
    }[]
    unmatched_orders: string[]
  }
}

export default function ReviewQueue() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [error, setError] = useState('')
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/reviews', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(data => setReviews(data))
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to load reviews.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  async function decide(
    id: number,
    status: 'approved' | 'rejected'
  ) {
    setBusy(true)
    setError('')

    try {
      const response = await fetch(`/api/reviews/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          note: notes[id] || ''
        })
      })

      if (!response.ok) throw new Error()

      const updated: Review = await response.json()

      setReviews(current =>
        current.map(review =>
          review.id === id ? updated : review
        )
      )
    } catch {
      setError('Unable to save decision. Refresh and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="analysis-panel email-intake">
      <h2>Disruption Review Queue</h2>

      <button
        disabled={loading || busy}
        onClick={() => {
          setLoading(true)
          setError('')
          setRefreshKey(key => key + 1)
        }}
      >
        Refresh reviews
      </button>

      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading reviews...</p>}

      {!loading && reviews.length === 0 && (
        <p>No disruption reports found.</p>
      )}

      {reviews.map(review => (
        <article className="action-card" key={review.id}>
          <span className={
            review.status === 'approved'
              ? 'badge low'
              : 'badge high'
          }>
            {review.status.toUpperCase()}
          </span>

          <h3>
            {review.extraction.supplier_name ?? 'Unknown supplier'}
          </h3>

          <p>{review.email_subject}</p>
          <p>{review.extraction.summary}</p>

          <p>
            Delay: {review.extraction.delay_days ?? 'Unknown'} days
          </p>

          <p>
            Orders: {
              review.extraction.purchase_order_ids.join(', ')
            }
          </p>

          <details>
            <summary>View original supplier email</summary>
            <p>{review.email_body}</p>
          </details>

          <h4>Database verification</h4>

          {review.verification.matched_orders.map(order => (
            <p key={order.id}>
              {order.id} — {order.part} — {order.match_status}
            </p>
          ))}

          {review.verification.unmatched_orders.length > 0 && (
            <p>
              Unmatched orders: {
                review.verification.unmatched_orders.join(', ')
              }
            </p>
          )}

          {review.status === 'pending' ? (
            <>
              <textarea
                aria-label="Review note"
                placeholder="Enter review comments..."
                maxLength={2000}
                value={notes[review.id] || ''}
                onChange={event => {
                  const value = event.target.value
                  setNotes(current => ({
                    ...current,
                    [review.id]: value
                  }))
                }}
              />

              <button
                disabled={busy || loading}
                onClick={() => decide(review.id, 'approved')}
              >
                Approve
              </button>

              <button
                disabled={busy || loading}
                onClick={() => decide(review.id, 'rejected')}
              >
                Reject
              </button>
            </>
          ) : (
            <p>Review note: {review.review_note || 'None'}</p>
          )}
        </article>
      ))}
    </section>
  )
}