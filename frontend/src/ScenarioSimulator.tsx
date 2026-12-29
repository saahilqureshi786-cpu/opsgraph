import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

type Order = {
  id: string
  part: string
}

type Simulation = {
  id: string
  part: string
  supplier_name: string
  quantity: number
  stock_on_hand: number
  daily_demand: number
  delay_days: number
  inventory_coverage_days: number | null
  potential_shortage_units: number
  potential_gap_days: number
  risk: string
}

export default function ScenarioSimulator() {
  const [orders, setOrders] = useState<Order[]>([])
  const [orderId, setOrderId] = useState('')
  const [delay, setDelay] = useState(20)
  const [result, setResult] = useState<Simulation | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/purchase-orders', {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then((data: Order[]) => {
        setOrders(data)
        setOrderId(
          data.find(order => order.id === 'PO-1003')?.id
          ?? data[0]?.id
          ?? ''
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to load purchase orders.')
        }
      })

    return () => controller.abort()
  }, [])

  async function runSimulation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch(
        `/api/simulate/${encodeURIComponent(orderId)}?delay_days=${delay}`
      )

      if (!response.ok) throw new Error()

      setResult(await response.json())

    } catch {
      setError('Unable to run simulation.')
    } finally {
      setLoading(false)
    }
  }

  const days = result
    ? [...new Set(
        Array.from({ length: 5 }, (_, index) =>
          Math.round(result.delay_days * index / 4)
        )
      )]
    : []

  return (
    <section className="analysis-panel scenario-panel">
      <h2>What-If Simulation</h2>

      <form
        className="scenario-form"
        onSubmit={runSimulation}
      >
        <label htmlFor="simulation-order">
          Purchase order
        </label>

        <select
          id="simulation-order"
          value={orderId}
          disabled={loading}
          onChange={event => {
            setOrderId(event.target.value)
            setResult(null)
          }}
        >
          <option value="" disabled>Select an order</option>

          {orders.map(order => (
            <option key={order.id} value={order.id}>
              {order.id} — {order.part}
            </option>
          ))}
        </select>

        <label htmlFor="simulation-delay">
          Supplier delay: {delay} days
        </label>

        <input
          id="simulation-delay"
          type="range"
          min={0}
          max={365}
          value={delay}
          disabled={loading}
          onChange={event => {
            setDelay(Number(event.target.value))
            setResult(null)
          }}
        />

        <button disabled={loading || !orderId}>
          {loading ? 'Simulating...' : 'Run simulation'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {result && (
        <article className="action-card">
          <span className={
            result.risk === 'High'
              ? 'badge high'
              : 'badge low'
          }>
            {result.risk} risk
          </span>

          <h3>{result.part}</h3>
          <p>Supplier: {result.supplier_name}</p>
          <p>Current inventory: {result.stock_on_hand} units</p>
          <p>Daily demand: {result.daily_demand} units</p>

          <p>
            Inventory coverage: {
              result.inventory_coverage_days === null
                ? 'No daily demand'
                : `${result.inventory_coverage_days} days`
            }
          </p>

          <p>
            Potential shortage: {
              result.potential_shortage_units
            } units
          </p>

          <p>
            Potential supply gap: {
              result.potential_gap_days
            } days
          </p>

          <h4>Projected remaining inventory</h4>

          {days.map(day => {
            const stock = Math.max(
              0,
              result.stock_on_hand - day * result.daily_demand
            )

            const width = result.stock_on_hand > 0
              ? stock / result.stock_on_hand * 100
              : 0

            return (
              <div className="projection-row" key={day}>
                <span>Day {day}</span>

                <div className="projection-track">
                  <div
                    className="projection-bar"
                    style={{ width: `${width}%` }}
                  />
                </div>

                <span>{stock} units</span>
              </div>
            )
          })}

          <small>
            Assumes constant demand, delivery due today
            and no alternative replenishment.
          </small>
        </article>
      )}
    </section>
  )
}