'use client'

import type { Dish } from '@/types'

interface Row {
  dish: Dish
  orderCount: number
  companies: string[]
}

interface Props {
  from: string
  to: string
  company_id: string
  companies: { id: string; name: string }[]
  rows: Row[]
  totalOrders: number
  totalRevenue: number
}

function formatPrice(n: number) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function downloadCSV(rows: Row[], from: string, to: string) {
  const headers = ['Plato', 'Categoría', 'Empresas', 'Pedidos', 'Precio unit.', 'Total']
  const data = rows.map((r) => [
    r.dish.name ?? '—',
    r.dish.category === 'MAIN' ? 'Principal' : 'Postre',
    r.companies.join(', '),
    String(r.orderCount),
    String(r.dish.price ?? 0),
    String(r.orderCount * (r.dish.price ?? 0)),
  ])
  const csv = [headers, ...data].map((row) => row.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `produccion-${from}-${to}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function ProductionClient({ from, to, company_id, companies, rows, totalOrders, totalRevenue }: Props) {
  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-bold text-cream">Reporte de Producción</h1>
        <button
          onClick={() => downloadCSV(rows, from, to)}
          className="flex items-center gap-2 px-4 py-2 border border-cream/20 text-cream/70 text-sm rounded-lg hover:border-teal/50 hover:text-teal transition-colors"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v7.586l2.293-2.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 11.586V4a1 1 0 011-1zm-7 13a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
          Descargar CSV
        </button>
      </div>
      <p className="text-sm text-cream/50 mb-6">Pedidos confirmados por fecha</p>

      {/* Filters */}
      <form className="flex gap-4 mb-6 flex-wrap items-end">
        <div>
          <label className="block text-xs text-cream/50 mb-1">Desde</label>
          <input
            type="date"
            name="from"
            defaultValue={from}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>
        <div>
          <label className="block text-xs text-cream/50 mb-1">Hasta</label>
          <input
            type="date"
            name="to"
            defaultValue={to}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>
        <div>
          <label className="block text-xs text-cream/50 mb-1">Empresa</label>
          <select
            name="company_id"
            defaultValue={company_id}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option value="">Todas</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors"
        >
          Filtrar
        </button>
      </form>

      {/* Summary */}
      <div className="flex gap-4 mb-6">
        <div className="bg-surface border border-cream/10 rounded-xl px-5 py-4">
          <p className="text-xs text-cream/50">Total pedidos</p>
          <p className="text-3xl font-bold text-teal">{totalOrders}</p>
        </div>
        <div className="bg-surface border border-cream/10 rounded-xl px-5 py-4">
          <p className="text-xs text-cream/50">Platos distintos</p>
          <p className="text-3xl font-bold text-cream">{rows.length}</p>
        </div>
        <div className="bg-surface border border-cream/10 rounded-xl px-5 py-4">
          <p className="text-xs text-cream/50">Total facturado</p>
          <p className="text-3xl font-bold text-teal">{formatPrice(totalRevenue)}</p>
        </div>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="bg-surface border border-cream/10 rounded-xl py-16 text-center text-cream/30">
          Sin pedidos para este período{company_id ? ' y empresa' : ''}.
        </div>
      ) : (
        <div className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream/10">
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Plato</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Categoría</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Empresas</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Pedidos</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Precio unit.</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.dish.id} className={i !== rows.length - 1 ? 'border-b border-cream/10' : ''}>
                  <td className="px-5 py-4 text-cream font-medium">{row.dish.name ?? '—'}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      row.dish.category === 'MAIN'
                        ? 'bg-teal/20 text-teal'
                        : 'bg-terracota/20 text-terracota'
                    }`}>
                      {row.dish.category === 'MAIN' ? 'Principal' : 'Postre'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-cream/50 text-xs">
                    {row.companies.length > 0 ? row.companies.join(', ') : '—'}
                  </td>
                  <td className="px-5 py-4 text-right text-cream font-bold">{row.orderCount}</td>
                  <td className="px-5 py-4 text-right text-cream/60">{formatPrice(row.dish.price ?? 0)}</td>
                  <td className="px-5 py-4 text-right text-cream font-semibold">{formatPrice(row.orderCount * (row.dish.price ?? 0))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-cream/10 bg-carbon/30">
                <td colSpan={3} className="px-5 py-3 text-xs text-cream/50 font-medium uppercase">Total</td>
                <td className="px-5 py-3 text-right text-teal font-bold">{totalOrders}</td>
                <td />
                <td className="px-5 py-3 text-right text-teal font-bold">{formatPrice(totalRevenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
