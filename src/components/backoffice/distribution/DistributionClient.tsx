'use client'

import { useState, useTransition } from 'react'
import { packOrder, unpackOrder } from '@/app/backoffice/(admin)/distribution/actions'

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

export function DistributionClient({ date, groups: initial }: Props) {
  const [groups, setGroups] = useState(initial)
  const [isPending, startTransition] = useTransition()

  const allEmployeeGroups = groups.flatMap((g) => groupByEmployee(g.orders))
  const totalEmployees = allEmployeeGroups.length
  const totalPackedEmployees = allEmployeeGroups.filter((eg) => eg.orders.every((o) => o.packed_at)).length

  function toggleEmployee(empOrders: OrderRow[]) {
    const allPacked = empOrders.every((o) => !!o.packed_at)
    const now = new Date().toISOString()
    const ids = empOrders.map((o) => o.id)

    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        orders: g.orders.map((o) =>
          ids.includes(o.id) ? { ...o, packed_at: allPacked ? null : now } : o
        ),
      }))
    )

    startTransition(async () => {
      try {
        await Promise.all(ids.map((id) => (allPacked ? unpackOrder(id) : packOrder(id))))
      } catch {
        setGroups((prev) =>
          prev.map((g) => ({
            ...g,
            orders: g.orders.map((o) =>
              ids.includes(o.id) ? { ...o, packed_at: allPacked ? 'revert' : null } : o
            ),
          }))
        )
      }
    })
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-cream">Reporte de Distribución</h1>
          <p className="text-sm text-cream/50">{date}</p>
        </div>
        <div className="flex gap-3">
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

      {/* Progress bar */}
      {totalEmployees > 0 && (
        <div className="mb-6">
          <div className="flex justify-between text-xs text-cream/40 mb-1">
            <span>Progreso de embolsado</span>
            <span>{Math.round((totalPackedEmployees / totalEmployees) * 100)}%</span>
          </div>
          <div className="h-2 bg-surface rounded-full overflow-hidden border border-cream/10">
            <div
              className="h-full bg-teal transition-all duration-300 rounded-full"
              style={{ width: `${(totalPackedEmployees / totalEmployees) * 100}%` }}
            />
          </div>
        </div>
      )}

      {groups.length === 0 ? (
        <div className="bg-surface border border-cream/10 rounded-xl py-16 text-center text-cream/30">
          Sin pedidos para esta fecha.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => {
            const employeeGroups = groupByEmployee(group.orders)
            const packedCount = employeeGroups.filter((eg) => eg.orders.every((o) => o.packed_at)).length
            const allPacked = packedCount === employeeGroups.length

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
                    {packedCount}/{employeeGroups.length} embolsados
                  </span>
                </div>

                {/* Column headers */}
                <div className="grid grid-cols-[5rem_1fr_1fr_auto] gap-4 px-5 py-2 border-b border-cream/5 text-xs text-cream/30 uppercase tracking-wide">
                  <span>DNI</span>
                  <span>Nombre</span>
                  <span>Pedido</span>
                  <span />
                </div>

                {/* Employee rows */}
                <div>
                  {employeeGroups.map((eg, idx) => {
                    const isPacked = eg.orders.every((o) => !!o.packed_at)
                    const mains = eg.orders.filter((o) => o.dish?.category === 'MAIN')
                    const desserts = eg.orders.filter((o) => o.dish?.category === 'DESSERT')

                    return (
                      <div
                        key={eg.employeeId}
                        className={`grid grid-cols-[5rem_1fr_1fr_auto] gap-4 items-center px-5 py-3.5 transition-colors ${
                          idx !== employeeGroups.length - 1 ? 'border-b border-cream/5' : ''
                        } ${isPacked ? 'bg-teal/5' : ''}`}
                      >
                        {/* DNI */}
                        <code className="text-xs font-mono text-cream/40 truncate">
                          {eg.employee?.dni}
                        </code>

                        {/* Name */}
                        <span className={`text-sm font-medium truncate ${isPacked ? 'text-cream/40 line-through' : 'text-cream'}`}>
                          {eg.employee?.full_name}
                        </span>

                        {/* Dishes */}
                        <div className="flex flex-col gap-1 min-w-0">
                          {mains.map((o) => (
                            <div key={o.id} className="flex items-center gap-1.5 min-w-0">
                              <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-teal/15 text-teal font-medium">P</span>
                              <span className={`text-xs truncate ${isPacked ? 'text-cream/40' : 'text-cream/80'}`}>
                                {o.dish?.name ?? o.dish_name ?? '—'}
                              </span>
                            </div>
                          ))}
                          {desserts.map((o) => (
                            <div key={o.id} className="flex items-center gap-1.5 min-w-0">
                              <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota font-medium">D</span>
                              <span className={`text-xs truncate ${isPacked ? 'text-cream/40' : 'text-cream/80'}`}>
                                {o.dish?.name ?? o.dish_name ?? '—'}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Pack button */}
                        <button
                          onClick={() => toggleEmployee(eg.orders)}
                          disabled={isPending}
                          className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            isPacked
                              ? 'bg-teal/20 border-teal/40 text-teal hover:bg-teal/10'
                              : 'bg-carbon border-cream/20 text-cream/50 hover:border-cream/40 hover:text-cream'
                          }`}
                        >
                          {isPacked ? (
                            <>
                              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                                <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                              </svg>
                              Embolsado
                            </>
                          ) : (
                            'Embolsar'
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
