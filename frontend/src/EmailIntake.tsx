import { useState } from 'react'
import type { FormEvent } from 'react'

type MatchedOrder = {
  id: string
  part: string
  quantity: number
  supplier_name: string
  stock_on_hand: number | null
  daily_demand: number | null
  match_status: string
}

type Verification = {
  matched_orders: MatchedOrder[]
  unmatched_orders: string[]
}

type Extraction = {
  is_disruption: boolean
  supplier_name: string | null
  purchase_order_ids: string[]
  affected_parts: string[]
  delay_days: number | null
  summary: string
  evidence: string[]
}

export default function EmailIntake() {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [result, setResult] = useState<Extraction | null>(null)
  const [verification, setVerification] =
    useState<Verification | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function analyzeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)
    setVerification(null)

    try {
      const response = await fetch('/api/ingest/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, body })
      })

      if (!response.ok) {
        throw new Error('Email analysis failed.')
      }

      const data = await response.json()

      setResult(data.extraction)
      setVerification(data.verification ?? null)

    } catch {
      setError('Unable to analyze email. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="analysis-panel email-intake">
      <h2>AI Disruption Intelligence</h2>

      <form onSubmit={analyzeEmail}>
        <label htmlFor="subject">Supplier email subject</label>

        <input
          id="subject"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          placeholder="Shipment delay notification"
        />

        <label htmlFor="body">Email content</label>

        <textarea
          id="body"
          value={body}
          onChange={e => setBody(e.target.value)}
          placeholder="Paste the supplier email here..."
          rows={6}
          maxLength={10000}
          required
        />

        <button disabled={loading || !body.trim()}>
          {loading ? 'Analyzing email...' : 'Analyze disruption'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {result && (
        <article className="action-card">
          <span className="badge high">Review required</span>

          <h3>
            {result.is_disruption
              ? 'Disruption detected'
              : 'No disruption detected'}
          </h3>

          <p>
            <strong>Supplier:</strong>{' '}
            {result.supplier_name ?? 'Unknown'}
          </p>

          <p>
            <strong>Orders:</strong>{' '}
            {result.purchase_order_ids.join(', ') || 'Unknown'}
          </p>

          <p>
            <strong>Parts:</strong>{' '}
            {result.affected_parts.join(', ') || 'Unknown'}
          </p>

          <p>
            <strong>Delay:</strong>{' '}
            {result.delay_days === null
              ? 'Unknown'
              : `${result.delay_days} days`}
          </p>

          <p>{result.summary}</p>

          <h4>Supporting evidence</h4>

          {result.evidence.map((quote, index) => (
            <blockquote key={index}>{quote}</blockquote>
          ))}

          {verification ? (
            <div className="verification-panel">

              <h3>Purchase Order Verification</h3>

              {verification.matched_orders.map(order => (
                <div className="action-card" key={order.id}>

                  <span className={
                    order.match_status === 'Matched'
                      ? 'badge low'
                      : 'badge high'
                  }>
                    {order.match_status}
                  </span>

                  <h4>{order.id} — {order.part}</h4>

                  <p>Supplier: {order.supplier_name}</p>
                  <p>Order quantity: {order.quantity}</p>

                  <p>
                    Stock on hand: {order.stock_on_hand ?? 'Unknown'}
                  </p>

                  <p>
                    Daily demand: {order.daily_demand ?? 'Unknown'}
                  </p>

                </div>
              ))}

              {verification.unmatched_orders.length > 0 && (
                <p role="alert">
                  Unmatched orders:{' '}
                  {verification.unmatched_orders.join(', ')}
                </p>
              )}

              {verification.matched_orders.length === 0 &&
                verification.unmatched_orders.length === 0 && (
                  <p>No purchase orders to verify.</p>
                )}

            </div>
          ) : (
            <p>Database verification unavailable.</p>
          )}

        </article>
      )}
    </section>
  )
}