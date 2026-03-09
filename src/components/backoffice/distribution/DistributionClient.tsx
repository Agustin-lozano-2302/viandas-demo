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
}

interface GroupedCompany {
  company_id: string
  company_name: string
  orders: OrderRow[]
}

interface Props {
  date: string
  groups: GroupedCompany[]
}

export function DistributionClient({ date, groups: initial }: Props) {
  const [groups, setGroups] = useState(initial)
  const [isPending, startTransition] = useTransition()

  const totalOrders = groups.reduce((s, g) => s + g.orders.length, 0)
  const totalPacked = groups.reduce((s, g) => s + g.orders.filter((o) => o.packed_at).length, 0)

  function togglePacked(orderId: string, currentPacked: boolean) {
    // Optimistic update
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        orders: g.orders.map((o) =>
          o.id === orderId
            ? { ...o, packed_at: currentPacked ? null : new Date().toISOString() }
            : o
        ),
      }))
    )

    startTransition(async () => {
      try {
        if (currentPacked) {
          await unpackOrder(orderId)
        } else {
          await packOrder(orderId)
        }
      } catch {
        // Revert on error
        setGroups((prev) =>
          prev.map((g) => ({
            ...g,
            orders: g.orders.map((o) =>
              o.id === orderId ? { ...o, packed_at: currentPacked ? 'revert' : null } : o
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
            <p className="text-2xl font-bold text-teal">{totalPacked}</p>
          </div>
          <div className="bg-surface border border-cream/10 rounded-xl px-5 py-3 text-center">
            <p className="text-xs text-cream/40">Total</p>
            <p className="text-2xl font-bold text-cream">{totalOrders}</p>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      {totalOrders > 0 && (
        <div className="mb-6">
          <div className="flex justify-between text-xs text-cream/40 mb-1">
            <span>Progreso de embolsado</span>
            <span>{Math.round((totalPacked / totalOrders) * 100)}%</span>
          </div>
          <div className="h-2 bg-surface rounded-full overflow-hidden border border-cream/10">
            <div
              className="h-full bg-teal transition-all duration-300 rounded-full"
              style={{ width: `${(totalPacked / totalOrders) * 100}%` }}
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
            const packed = group.orders.filter((o) => o.packed_at).length
            const allPacked = packed === group.orders.length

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
                    {allPacked && (
                      <span className="w-2 h-2 rounded-full bg-teal shrink-0" />
                    )}
                    <h3 className="text-cream font-semibold">{group.company_name}</h3>
                    <span className="text-sm text-cream/40">
                      {group.orders.length} pedido{group.orders.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <span className={`text-sm font-medium ${allPacked ? 'text-teal' : 'text-cream/50'}`}>
                    {packed}/{group.orders.length} embolsados
                  </span>
                </div>

                {/* Orders */}
                <div>
                  {group.orders.map((order, idx) => {
                    const isPacked = !!order.packed_at

                    return (
                      <div
                        key={order.id}
                        className={`flex items-center gap-4 px-5 py-3.5 transition-colors ${
                          idx !== group.orders.length - 1 ? 'border-b border-cream/5' : ''
                        } ${isPacked ? 'bg-teal/5' : ''}`}
                      >
                        {/* Employee info */}
                        <div className="flex-1 min-w-0 flex items-center gap-4">
                          <code className="text-xs font-mono text-cream/40 w-20 shrink-0">
                            {order.employee?.dni}
                          </code>
                          <span
                            className={`text-sm font-medium truncate ${
                              isPacked ? 'text-cream/50 line-through' : 'text-cream'
                            }`}
                          >
                            {order.employee?.full_name}
                          </span>
                        </div>

                        {/* Dish */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              order.dish?.category === 'MAIN'
                                ? 'bg-teal/15 text-teal'
                                : 'bg-terracota/15 text-terracota'
                            }`}
                          >
                            {order.dish?.category === 'MAIN' ? 'Principal' : 'Postre'}
                          </span>
                          <span
                            className={`text-sm ${isPacked ? 'text-cream/40' : 'text-cream/80'}`}
                          >
                            {order.dish?.name ?? '—'}
                          </span>
                        </div>

                        {/* Pack toggle */}
                        <button
                          onClick={() => togglePacked(order.id, isPacked)}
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
                            'Embolar'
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
