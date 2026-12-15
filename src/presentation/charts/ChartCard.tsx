import type { ReactNode } from 'react'

export interface LegendItem {
  name: string
  color: string
  kind: 'line' | 'bar'
}

export interface TableData {
  columns: string[]
  rows: (string | number)[][]
}

/** Cartão de gráfico: título, legenda (>= 2 séries), o gráfico e a visão em tabela. */
export function ChartCard(props: { title: string; subtitle?: string; legend: LegendItem[]; table: TableData; children: ReactNode }) {
  const { title, subtitle, legend, table, children } = props
  return (
    <section className="chart-card">
      <header>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </header>
      {legend.length >= 2 && (
        <ul className="legend" aria-label="Legenda">
          {legend.map((l) => (
            <li key={l.name}>
              <span className={`legend__key legend__key--${l.kind}`} style={{ background: l.color }} aria-hidden="true" />
              {l.name}
            </li>
          ))}
        </ul>
      )}
      {children}
      <details className="chart-card__table">
        <summary>Ver como tabela</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>{r.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
