import DependencyGraph from './DependencyGraph'
import ScenarioSimulator from './ScenarioSimulator'
import ReviewQueue from './ReviewQueue'
import EmailIntake from './EmailIntake'
import { useEffect, useState } from 'react'
import './App.css'

type PurchaseOrder = {
  id: string
  suppliers_id: number
  part: string
  quantity: number
}

type Impact = {
  affected_suppliers: number
  affected_orders: PurchaseOrder[]
  total_units_at_risk: number
}

type Risk = {
  part: string
  days_remaining: number
  risk: string
}

type Recommendation = {
  part: string
  risk: string
  priority: string
  recommended_action: string
}

export default function App() {
  const [impact, setImpact] = useState<Impact | null>(null)
  const [risks, setRisks] = useState<Risk[]>([])
  const [recommendations, setRecommendations] =
    useState<Recommendation[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/impact'),
      fetch('/api/risk'),
      fetch('/api/recommendations')
    ])
      .then(responses => {
        if (responses.some(response => !response.ok)) {
          throw new Error('API request failed')
        }
        return Promise.all(responses.map(response => response.json()))
      })
      .then(([impactData, riskData, recommendationData]) => {
        setImpact(impactData)
        setRisks(riskData)
        setRecommendations(recommendationData)
      })
      .catch(() => setError('Unable to connect to OpsGraph API'))
  }, [])

  if (error) return <p>{error}</p>
  if (!impact) return <p>Loading operational data...</p>

  return (
    <main className="dashboard">
      <header>
        <h1>OpsGraph</h1>
        <p>Operations Control Tower</p>
      </header>

      <section className="metrics">
        <div className="metric">
          <p>Delayed Suppliers</p>
          <h2>{impact.affected_suppliers}</h2>
        </div>
        <div className="metric">
          <p>Affected Orders</p>
          <h2>{impact.affected_orders.length}</h2>
        </div>
        <div className="metric">
          <p>Units at Risk</p>
          <h2>{impact.total_units_at_risk}</h2>
        </div>
      </section>

      <section>
        <h2>Affected Purchase Orders</h2>
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Part</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {impact.affected_orders.map(order => (
              <tr key={order.id}>
                <td>{order.id}</td>
                <td>{order.part}</td>
                <td>{order.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="analysis-panel">
        <h2>Inventory Risk Monitor</h2>
        <table>
          <thead>
            <tr>
              <th>Part</th>
              <th>Days Remaining</th>
              <th>Risk Level</th>
            </tr>
          </thead>
          <tbody>
            {risks.map(item => (
              <tr key={item.part}>
                <td>{item.part}</td>
                <td>{item.days_remaining} days</td>
                <td>
                  <span className={`badge ${item.risk.toLowerCase()}`}>
                    {item.risk}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="analysis-panel">
        <h2>Recommended Actions</h2>
        {recommendations.map(item => (
          <article className="action-card" key={item.part}>
            <span className={`badge ${item.risk.toLowerCase()}`}>
              {item.priority}
            </span>
            <h3>{item.part}</h3>
            <p>{item.recommended_action}</p>
          </article>
        ))}
            </section>

      <EmailIntake />
      <ReviewQueue />
      <ScenarioSimulator />
      <DependencyGraph />
    </main>
  )
}

