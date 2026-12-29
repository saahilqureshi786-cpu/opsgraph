import { useEffect, useState } from 'react'

type GraphNode = {
  id: string
  type: 'supplier' | 'purchase_order' | 'part'
  label: string
  status?: string
  quantity?: number
  stock_on_hand?: number | null
  daily_demand?: number | null
}

type GraphEdge = {
  source: string
  target: string
  relation: string
}

type Graph = {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export default function DependencyGraph() {
  const [graph, setGraph] = useState<Graph | null>(null)
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<GraphNode | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/dependency-graph', {
      signal: controller.signal
    })
      .then(response => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then(data => setGraph(data))
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to load dependency graph.')
        }
      })

    return () => controller.abort()
  }, [])

  const nodes = new Map(
    graph?.nodes.map(node => [node.id, node]) ?? []
  )

  const edges = graph?.edges ?? []

  const suppliers = graph?.nodes.filter(
    node => node.type === 'supplier'
  ) ?? []

  function renderNode(node: GraphNode) {
    return (
      <button
        type="button"
        className={`graph-node ${node.type} ${
          node.status === 'Delayed' ? 'delayed' : ''
        } ${selected?.id === node.id ? 'selected' : ''}`}
        aria-pressed={selected?.id === node.id}
        onClick={() => setSelected(node)}
      >
        <small>{node.type.replace('_', ' ')}</small>
        <strong>{node.label}</strong>

        {node.status && <span>{node.status}</span>}

        {node.quantity !== undefined && (
          <span>{node.quantity} units ordered</span>
        )}

        {node.type === 'part' && (
          <span>Stock: {node.stock_on_hand ?? 'Unknown'}</span>
        )}
      </button>
    )
  }

  return (
    <section className="analysis-panel">
      <h2>Supply Chain Dependency Graph</h2>

      {error && <p role="alert">{error}</p>}
      {!graph && !error && <p>Loading graph...</p>}

      <label htmlFor="graph-supplier">Filter supplier</label>

      <select
        id="graph-supplier"
        className="graph-filter"
        value={filter}
        onChange={event => {
          setFilter(event.target.value)
          setSelected(null)
        }}
      >
        <option value="">All suppliers</option>

        {suppliers.map(supplier => (
          <option key={supplier.id} value={supplier.id}>
            {supplier.label}
          </option>
        ))}
      </select>

      <div className="graph-canvas">
        {suppliers
          .filter(supplier => !filter || supplier.id === filter)
          .map(supplier => (
            <div className="graph-group" key={supplier.id}>
              {renderNode(supplier)}

              <span className="graph-arrow">→</span>

              <div className="graph-paths">
                {edges
                  .filter(edge =>
                    edge.source === supplier.id &&
                    edge.relation === 'supplies'
                  )
                  .map(edge => {
                    const order = nodes.get(edge.target)

                    if (!order) return null

                    const partEdge = edges.find(
                      item =>
                        item.source === order.id &&
                        item.relation === 'contains'
                    )

                    const part = partEdge
                      ? nodes.get(partEdge.target)
                      : undefined

                    return (
                      <div className="graph-path" key={order.id}>
                        {renderNode(order)}

                        <span className="graph-arrow">→</span>

                        {part
                          ? renderNode(part)
                          : <span>No linked part</span>}
                      </div>
                    )
                  })}

                {!edges.some(
                  edge =>
                    edge.source === supplier.id &&
                    edge.relation === 'supplies'
                ) && <p>No linked purchase orders</p>}
              </div>
            </div>
          ))}
      </div>

      {selected && (
        <article className="action-card">
          <h3>{selected.label}</h3>

          <p>Entity: {selected.type.replace('_', ' ')}</p>

          {selected.status && (
            <p>Status: {selected.status}</p>
          )}

          {selected.quantity !== undefined && (
            <p>Order quantity: {selected.quantity}</p>
          )}

          {selected.type === 'part' && (
            <>
              <p>
                Inventory: {selected.stock_on_hand ?? 'Unknown'}
              </p>

              <p>
                Daily demand: {selected.daily_demand ?? 'Unknown'}
              </p>

              <p>
                Inventory coverage: {
                  typeof selected.stock_on_hand === 'number' &&
                  typeof selected.daily_demand === 'number' &&
                  selected.daily_demand > 0
                    ? `${(
                        selected.stock_on_hand /
                        selected.daily_demand
                      ).toFixed(1)} days`
                    : 'Not available'
                }
              </p>
            </>
          )}
        </article>
      )}
    </section>
  )
}