'use client'

import { useState } from 'react'
import { setDeliveryStatus } from '@/app/backoffice/(admin)/distribution/actions'
import type { DeliveryStatus } from '@/types'

interface OrderRow {
  id: string
  packed_at: string | null
  delivery_status: DeliveryStatus | null
  employee: {
    id: string
    dni: string
    full_name: string
    company: { id: string; name: string } | null
  } | null
  dish: { id: string; name: string; category: string } | null
  dish_name: string | null
}

interface GroupedCompany {
  company_id: string
  company_name: string
  orders: OrderRow[]
}

interface EmployeeGroup {
  employeeId: string
  employee: OrderRow['employee']
  orders: OrderRow[]
  delivery_status: DeliveryStatus | null
}

interface Props {
  date: string
  groups: GroupedCompany[]
}

const STATUS_CONFIG: Record<DeliveryStatus, { label: string; color: string; bg: string; border: string }> = {
  EMBOLSADO: { label: 'Embolsado',  color: 'text-teal',      bg: 'bg-teal/10',       border: 'border-teal/30' },
  ENTREGADO: { label: 'Entregado',  color: 'text-green-400', bg: 'bg-green-400/10',  border: 'border-green-400/30' },
  AUSENTE:   { label: 'Ausente',    color: 'text-amber-400', bg: 'bg-amber-400/10',  border: 'border-amber-400/30' },
  RECHAZADO: { label: 'Rechazado',  color: 'text-terracota-800', bg: 'bg-terracota-800/10',  border: 'border-terracota-800/30' },
}

function groupByEmployee(orders: OrderRow[]): EmployeeGroup[] {
  const map = new Map<string, EmployeeGroup>()
  for (const o of orders) {
    const eid = o.employee?.id ?? 'unknown'
    if (!map.has(eid)) {
      map.set(eid, { employeeId: eid, employee: o.employee, orders: [], delivery_status: o.delivery_status })
    }
    map.get(eid)!.orders.push(o)
  }
  return [...map.values()].sort((a, b) =>
    (a.employee?.full_name ?? '').localeCompare(b.employee?.full_name ?? '')
  )
}

function downloadCSV(date: string, groups: GroupedCompany[]) {
  const rows: string[][] = [['Empresa', 'Empleado', 'Plato', 'Categoría', 'Estado']]
  for (const g of groups) {
    const employeeGroups = groupByEmployee(g.orders)
    for (const eg of employeeGroups) {
      const label = eg.delivery_status ? STATUS_CONFIG[eg.delivery_status].label : 'Pendiente'
      for (const o of eg.orders) {
        rows.push([
          g.company_name,
          eg.employee?.full_name ?? '—',
          o.dish?.name ?? o.dish_name ?? '—',
          o.dish?.category === 'MAIN' ? 'Principal' : 'Postre',
          label,
        ])
      }
    }
  }
  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `distribucion-${date}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function DishList({ orders, faded }: { orders: OrderRow[]; faded?: boolean }) {
  const mains = orders.filter((o) => o.dish?.category === 'MAIN')
  const desserts = orders.filter((o) => o.dish?.category === 'DESSERT')
  return (
    <div className="flex flex-col gap-1 min-w-0">
      {mains.map((o) => (
        <div key={o.id} className="flex items-center gap-1.5 min-w-0">
          <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${faded ? 'bg-teal/10 text-teal/40' : 'bg-teal/15 text-teal'}`}>P</span>
          <span className={`text-xs truncate ${faded ? 'text-cream/30' : 'text-cream/80'}`}>{o.dish?.name ?? o.dish_name ?? '—'}</span>
        </div>
      ))}
      {desserts.map((o) => (
        <div key={o.id} className="flex items-center gap-1.5 min-w-0">
          <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${faded ? 'bg-terracota/10 text-terracota/40' : 'bg-terracota/15 text-terracota'}`}>D</span>
          <span className={`text-xs truncate ${faded ? 'text-cream/30' : 'text-cream/80'}`}>{o.dish?.name ?? o.dish_name ?? '—'}</span>
        </div>
      ))}
    </div>
  )
}

export function DistributionClient({ date, groups: initial }: Props) {
  const [groups, setGroups] = useState(initial)
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set())
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const allEmployeeGroups = groups.flatMap((g) => groupByEmployee(g.orders))
  const totalEmployees = allEmployeeGroups.length
  const countByStatus = (s: DeliveryStatus | null) =>
    allEmployeeGroups.filter((eg) => eg.delivery_status === s).length

  async function updateStatus(empOrders: OrderRow[], status: DeliveryStatus | null) {
    const ids = empOrders.map((o) => o.id)
    setLoadingIds((prev) => new Set([...prev, ...ids]))

    // Optimistic update
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        orders: g.orders.map((o) =>
          ids.includes(o.id) ? { ...o, delivery_status: status } : o
        ),
      }))
    )

    try {
      const results = await Promise.all(ids.map((id) => setDeliveryStatus(id, status)))
      const failed = results.find((r) => r?.error)
      if (failed?.error) {
        // Revert
        setGroups((prev) =>
          prev.map((g) => ({
            ...g,
            orders: g.orders.map((o) =>
              ids.includes(o.id) ? { ...o, delivery_status: empOrders[0].delivery_status } : o
            ),
          }))
        )
        setErrorMsg(failed.error)
        setTimeout(() => setErrorMsg(null), 4000)
      }
    } finally {
      setLoadingIds((prev) => {
        const next = new Set(prev)
        ids.forEach((id) => next.delete(id))
        return next
      })
    }
  }

  return (
    <div>
      {errorMsg && (
        <div className="fixed top-4 right-4 z-50 bg-terracota text-white text-sm px-4 py-3 rounded-xl shadow-lg">
          {errorMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-cream">Reporte de Distribución</h1>
          <p className="text-sm text-cream/50">{date}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => downloadCSV(date, groups)}
            className="flex items-center gap-2 px-4 py-2 border border-cream/20 text-cream/70 text-sm rounded-lg hover:border-teal/50 hover:text-teal transition-colors"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v7.586l2.293-2.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 11.586V4a1 1 0 011-1zm-7 13a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
            CSV
          </button>
          {/* Stats */}
          <StatBadge label="Total" value={totalEmployees} color="text-cream" />
          <StatBadge label="Embolsados" value={countByStatus('EMBOLSADO')} color="text-teal" />
          <StatBadge label="Entregados" value={countByStatus('ENTREGADO')} color="text-green-400" />
          <StatBadge label="Ausentes" value={countByStatus('AUSENTE')} color="text-amber-400" />
          <StatBadge label="Rechazados" value={countByStatus('RECHAZADO')} color="text-terracota-800" />
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="bg-surface border border-cream/10 rounded-xl py-16 text-center text-cream/30">
          Sin pedidos para esta fecha.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => {
            const employeeGroups = groupByEmployee(group.orders)
            const pending = employeeGroups.filter((eg) => eg.delivery_status === null)
            const processed = employeeGroups.filter((eg) => eg.delivery_status !== null)

            return (
              <div
                key={group.company_id}
                className="bg-surface border border-cream/10 rounded-xl overflow-hidden"
              >
                {/* Company header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-cream/10">
                  <div className="flex items-center gap-3">
                    <h3 className="text-cream font-semibold">{group.company_name}</h3>
                    <span className="text-sm text-cream/40">
                      {employeeGroups.length} empleado{employeeGroups.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <span className="text-sm text-cream/40">
                    {processed.length}/{employeeGroups.length} procesados
                  </span>
                </div>

                {/* Pending */}
                {pending.length > 0 && (
                  <>
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-4 px-5 py-2 border-b border-cream/5 text-xs text-cream/30 uppercase tracking-wide">
                      <span>Nombre</span><span>Pedido</span><span>Estado</span>
                    </div>
                    {pending.map((eg, idx) => {
                      const isLoading = eg.orders.some((o) => loadingIds.has(o.id))
                      return (
                        <div
                          key={eg.employeeId}
                          className={`grid grid-cols-[1fr_1fr_auto] gap-4 items-center px-5 py-3.5 ${idx !== pending.length - 1 ? 'border-b border-cream/5' : ''}`}
                        >
                          <span className="text-sm font-medium truncate text-cream">{eg.employee?.full_name}</span>
                          <DishList orders={eg.orders} />
                          <div className="shrink-0 flex gap-1.5">
                            <ActionButton label="Embolsar" disabled={isLoading} onClick={() => updateStatus(eg.orders, 'EMBOLSADO')} variant="default" />
                            <ActionButton label="Ausente" disabled={isLoading} onClick={() => updateStatus(eg.orders, 'AUSENTE')} variant="warn" />
                            <ActionButton label="Rechazar" disabled={isLoading} onClick={() => updateStatus(eg.orders, 'RECHAZADO')} variant="danger" />
                          </div>
                        </div>
                      )
                    })}
                  </>
                )}

                {/* Processed */}
                {processed.length > 0 && (
                  <>
                    <div className={`px-5 py-2 text-xs text-cream/40 uppercase tracking-wide font-medium bg-cream/5 ${pending.length > 0 ? 'border-t border-cream/10' : ''}`}>
                      Procesados
                    </div>
                    {processed.map((eg, idx) => {
                      const cfg = STATUS_CONFIG[eg.delivery_status!]
                      const isLoading = eg.orders.some((o) => loadingIds.has(o.id))
                      const faded = eg.delivery_status === 'ENTREGADO' || eg.delivery_status === 'AUSENTE' || eg.delivery_status === 'RECHAZADO'

                      return (
                        <div
                          key={eg.employeeId}
                          className={`grid grid-cols-[1fr_1fr_auto] gap-4 items-center px-5 py-3.5 bg-cream/2 ${idx !== processed.length - 1 ? 'border-b border-cream/5' : ''}`}
                        >
                          <span className={`text-sm font-medium truncate ${faded ? 'text-cream/30 line-through' : 'text-cream/60'}`}>
                            {eg.employee?.full_name}
                          </span>
                          <DishList orders={eg.orders} faded={faded} />
                          <div className="shrink-0 flex items-center gap-2">
                            {/* Current status badge */}
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
                              {cfg.label}
                            </span>
                            {/* Contextual next action */}
                            {eg.delivery_status === 'EMBOLSADO' && (
                              <ActionButton label="Entregar" disabled={isLoading} onClick={() => updateStatus(eg.orders, 'ENTREGADO')} variant="primary" />
                            )}
                            {/* Reset to pending */}
                            <button
                              onClick={() => updateStatus(eg.orders, null)}
                              disabled={isLoading}
                              className="text-xs text-cream/20 hover:text-cream/50 transition-colors disabled:opacity-30"
                              title="Deshacer"
                            >
                              ↩
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function StatBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-surface border border-cream/10 rounded-xl px-4 py-2.5 text-center min-w-16">
      <p className="text-[10px] text-cream/40">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

function ActionButton({
  label, disabled, onClick, variant,
}: {
  label: string; disabled: boolean; onClick: () => void
  variant: 'default' | 'primary' | 'warn' | 'danger'
}) {
  const styles = {
    default: 'border-cream/20 text-cream/50 hover:border-cream/40 hover:text-cream',
    primary: 'border-teal/40 text-teal hover:bg-teal/10',
    warn:    'border-amber-400/30 text-amber-400/70 hover:border-amber-400/60 hover:text-amber-400',
    danger:  'border-terracota/30 text-terracota/70 hover:border-terracota/60 hover:text-terracota',
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border bg-carbon transition-colors disabled:opacity-40 ${styles[variant]}`}
    >
      {label}
    </button>
  )
}
