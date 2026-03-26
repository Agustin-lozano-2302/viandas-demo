'use client'

import { useState } from 'react'
import { packOrder } from '@/app/backoffice/(admin)/distribution/actions'

interface OrderRow {
  id: string
  packed_at: string | null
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
}

interface Props {
  date: string
  groups: GroupedCompany[]
}

function groupByEmployee(orders: OrderRow[]): EmployeeGroup[] {
  const map = new Map<string, EmployeeGroup>()
  for (const o of orders) {
    const eid = o.employee?.id ?? 'unknown'
    if (!map.has(eid)) map.set(eid, { employeeId: eid, employee: o.employee, orders: [] })
    map.get(eid)!.orders.push(o)
  }
  return [...map.values()].sort((a, b) =>
    (a.employee?.full_name ?? '').localeCompare(b.employee?.full_name ?? '')
  )
}

function downloadCSV(date: string, groups: GroupedCompany[]) {
  const rows: string[][] = [['Empresa', 'Empleado', 'Plato', 'Categoría', 'Embolsado']]
  for (const g of groups) {
    for (const o of g.orders) {
      rows.push([
        g.company_name,
        o.employee?.full_name ?? '—',
        o.dish?.name ?? o.dish_name ?? '—',
        o.dish?.category === 'MAIN' ? 'Principal' : 'Postre',
        o.packed_at ? 'Sí' : 'No',
      ])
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

function formatPackedTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}

export function DistributionClient({ date, groups: initial }: Props) {
  const [groups, setGroups] = useState(initial)
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set())
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const allEmployeeGroups = groups.flatMap((g) => groupByEmployee(g.orders))
  const totalEmployees = allEmployeeGroups.length
  const totalPackedEmployees = allEmployeeGroups.filter((eg) => eg.orders.every((o) => o.packed_at)).length

  async function packEmployee(empOrders: OrderRow[]) {
    const now = new Date().toISOString()
    const ids = empOrders.map((o) => o.id)

    setLoadingIds((prev) => new Set([...prev, ...ids]))

    // Optimistic update
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        orders: g.orders.map((o) =>
          ids.includes(o.id) ? { ...o, packed_at: now } : o
        ),
      }))
    )

    try {
      const results = await Promise.all(ids.map((id) => packOrder(id)))
      const failed = results.find((r) => r?.error)
      if (failed?.error) {
        // Revert on error
        setGroups((prev) =>
          prev.map((g) => ({
            ...g,
            orders: g.orders.map((o) =>
              ids.includes(o.id) ? { ...o, packed_at: null } : o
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
      {/* Error toast */}
      {errorMsg && (
        <div className="fixed top-4 right-4 z-50 bg-terracota text-white text-sm px-4 py-3 rounded-xl shadow-lg">
          {errorMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-cream">Reporte de Distribución</h1>
          <p className="text-sm text-cream/50">{date}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => downloadCSV(date, groups)}
            className="flex items-center gap-2 px-4 py-2 border border-cream/20 text-cream/70 text-sm rounded-lg hover:border-teal/50 hover:text-teal transition-colors"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v7.586l2.293-2.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 11.586V4a1 1 0 011-1zm-7 13a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
            Descargar CSV
          </button>
          <div className="bg-surface border border-cream/10 rounded-xl px-5 py-3 text-center">
            <p className="text-xs text-cream/40">Embolsados</p>
            <p className="text-2xl font-bold text-teal">{totalPackedEmployees}</p>
          </div>
          <div className="bg-surface border border-cream/10 rounded-xl px-5 py-3 text-center">
            <p className="text-xs text-cream/40">Empleados</p>
            <p className="text-2xl font-bold text-cream">{totalEmployees}</p>
          </div>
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
            const pending = employeeGroups.filter((eg) => !eg.orders.every((o) => o.packed_at))
            const packed = employeeGroups.filter((eg) => eg.orders.every((o) => o.packed_at))
            const allPacked = pending.length === 0

            return (
              <div
                key={group.company_id}
                className={`bg-surface border rounded-xl overflow-hidden transition-colors ${
                  allPacked ? 'border-teal/30' : 'border-cream/10'
                }`}
              >
                {/* Company header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-cream/10">
                  <div className="flex items-center gap-3">
                    {allPacked && <span className="w-2 h-2 rounded-full bg-teal shrink-0" />}
                    <h3 className="text-cream font-semibold">{group.company_name}</h3>
                    <span className="text-sm text-cream/40">
                      {employeeGroups.length} empleado{employeeGroups.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <span className={`text-sm font-medium ${allPacked ? 'text-teal' : 'text-cream/50'}`}>
                    {packed.length}/{employeeGroups.length} embolsados
                  </span>
                </div>

                {/* Pending employees */}
                {pending.length > 0 && (
                  <>
                    <div className="grid grid-cols-[1fr_1fr_auto] gap-4 px-5 py-2 border-b border-cream/5 text-xs text-cream/30 uppercase tracking-wide">
                      <span>Nombre</span>
                      <span>Pedido</span>
                      <span />
                    </div>
                    <div>
                      {pending.map((eg, idx) => {
                        const mains = eg.orders.filter((o) => o.dish?.category === 'MAIN')
                        const desserts = eg.orders.filter((o) => o.dish?.category === 'DESSERT')
                        const isLoading = eg.orders.some((o) => loadingIds.has(o.id))

                        return (
                          <div
                            key={eg.employeeId}
                            className={`grid grid-cols-[1fr_1fr_auto] gap-4 items-center px-5 py-3.5 transition-colors ${
                              idx !== pending.length - 1 ? 'border-b border-cream/5' : ''
                            }`}
                          >
                            <span className="text-sm font-medium truncate text-cream">
                              {eg.employee?.full_name}
                            </span>
                            <div className="flex flex-col gap-1 min-w-0">
                              {mains.map((o) => (
                                <div key={o.id} className="flex items-center gap-1.5 min-w-0">
                                  <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-teal/15 text-teal font-medium">P</span>
                                  <span className="text-xs truncate text-cream/80">
                                    {o.dish?.name ?? o.dish_name ?? '—'}
                                  </span>
                                </div>
                              ))}
                              {desserts.map((o) => (
                                <div key={o.id} className="flex items-center gap-1.5 min-w-0">
                                  <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota font-medium">D</span>
                                  <span className="text-xs truncate text-cream/80">
                                    {o.dish?.name ?? o.dish_name ?? '—'}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <button
                              onClick={() => packEmployee(eg.orders)}
                              disabled={isLoading}
                              className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium border bg-carbon border-cream/20 text-cream/50 hover:border-cream/40 hover:text-cream transition-colors disabled:opacity-50"
                            >
                              {isLoading ? 'Guardando...' : 'Embolsar'}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                {/* Packed employees */}
                {packed.length > 0 && (
                  <>
                    <div className={`px-5 py-2 text-xs text-teal/60 uppercase tracking-wide font-medium bg-teal/5 ${pending.length > 0 ? 'border-t border-cream/10' : ''}`}>
                      Embolsados
                    </div>
                    <div>
                      {packed.map((eg, idx) => {
                        const mains = eg.orders.filter((o) => o.dish?.category === 'MAIN')
                        const desserts = eg.orders.filter((o) => o.dish?.category === 'DESSERT')
                        const packedAt = eg.orders[0]?.packed_at
                        const isLoading = eg.orders.some((o) => loadingIds.has(o.id))

                        return (
                          <div
                            key={eg.employeeId}
                            className={`grid grid-cols-[1fr_1fr_auto] gap-4 items-center px-5 py-3.5 bg-teal/5 transition-colors ${
                              idx !== packed.length - 1 ? 'border-b border-cream/5' : ''
                            }`}
                          >
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-medium truncate text-cream/40 line-through">
                                {eg.employee?.full_name}
                              </span>
                              {packedAt && packedAt !== 'revert' && (
                                <span className="text-[10px] text-cream/30">
                                  {formatPackedTime(packedAt)}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-col gap-1 min-w-0">
                              {mains.map((o) => (
                                <div key={o.id} className="flex items-center gap-1.5 min-w-0">
                                  <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-teal/15 text-teal font-medium">P</span>
                                  <span className="text-xs truncate text-cream/40">
                                    {o.dish?.name ?? o.dish_name ?? '—'}
                                  </span>
                                </div>
                              ))}
                              {desserts.map((o) => (
                                <div key={o.id} className="flex items-center gap-1.5 min-w-0">
                                  <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota font-medium">D</span>
                                  <span className="text-xs truncate text-cream/40">
                                    {o.dish?.name ?? o.dish_name ?? '—'}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border bg-teal/10 border-teal/30 text-teal cursor-default">
                              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                                <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                              </svg>
                              Embolsado
                            </div>
                          </div>
                        )
                      })}
                    </div>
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
