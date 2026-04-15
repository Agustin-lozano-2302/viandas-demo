'use client'

import { useState, useRef } from 'react'
import { setInventory } from '@/app/backoffice/(admin)/inventory/actions'
import type { Dish } from '@/types'

const CAT_LABEL: Record<string, string> = {
  MAIN: 'Principales',
  DESSERT: 'Postres',
  SNACK: 'Snacks',
  BEVERAGE: 'Bebidas',
}

interface Props { dishes: Dish[] }

export function InventoryClient({ dishes: initial }: Props) {
  const [dishes, setDishes] = useState(initial)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('ALL')
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleConfirm(dish: Dish) {
    const raw = editValue.trim()
    const value = raw === '' || raw === '∞' ? null : parseInt(raw)
    if (raw !== '' && raw !== '∞' && (isNaN(value!) || value! < 0)) return

    setLoadingId(dish.id)
    setError(null)
    const result = await setInventory(dish.id, value ?? null)
    if (result?.error) {
      setError(result.error)
    } else {
      setDishes((prev) => prev.map((d) => d.id === dish.id ? { ...d, inventory: value as number } : d))
      setEditingId(null)
    }
    setLoadingId(null)
  }

  function startEdit(dish: Dish) {
    const inv = dish.inventory
    setEditValue(inv === null || inv === undefined ? '' : String(inv))
    setEditingId(dish.id)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditValue('')
  }

  const categories = Array.from(new Set(initial.map((d) => d.category ?? 'Otros')))

  const filtered = dishes.filter((d) => {
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = catFilter === 'ALL' || d.category === catFilter
    return matchSearch && matchCat
  })

  const byCategory = filtered.reduce<Record<string, Dish[]>>((acc, d) => {
    const cat = d.category ?? 'Otros'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(d)
    return acc
  }, {})

  return (
    <div className="flex flex-col gap-5">
      {/* Search + filter bar */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <svg viewBox="0 0 20 20" fill="currentColor" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none">
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
          <input
            type="text"
            placeholder="Buscar plato..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-surface border border-cream/20 rounded-lg text-sm text-cream placeholder:text-cream/30 focus:outline-none focus:border-teal/50"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:border-teal/50"
        >
          <option value="ALL">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c} value={c}>{CAT_LABEL[c] ?? c}</option>
          ))}
        </select>
      </div>

      {error && (
        <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-4 py-3 rounded-xl">
          {error}
        </p>
      )}

      {filtered.length === 0 && (
        <p className="text-sm text-cream/30 text-center py-12">Sin resultados.</p>
      )}

      {Object.entries(byCategory).map(([cat, items]) => (
        <div key={cat}>
          <p className="text-xs font-semibold text-cream/40 uppercase tracking-wider mb-2">
            {CAT_LABEL[cat] ?? cat}
          </p>
          <div className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
            {items.map((dish, idx) => {
              const isLoading = loadingId === dish.id
              const isEditing = editingId === dish.id
              const inv = dish.inventory
              const isLimited = inv !== null && inv !== undefined

              return (
                <div
                  key={dish.id}
                  className={`flex items-center gap-4 px-5 py-3.5 ${idx !== items.length - 1 ? 'border-b border-cream/5' : ''}`}
                >
                  {/* Photo */}
                  {dish.photo_url ? (
                    <img src={dish.photo_url} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-carbon shrink-0" />
                  )}

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-cream truncate">{dish.name}</p>
                    <p className="text-xs text-cream/30">{CAT_LABEL[dish.category ?? ''] ?? dish.category}</p>
                  </div>

                  {/* Stock badge */}
                  <div className="shrink-0 w-20 text-right">
                    {isLimited ? (
                      <span className={`text-sm font-bold tabular-nums ${(inv ?? 0) > 0 ? 'text-teal' : 'text-terracota'}`}>
                        {inv} uds.
                      </span>
                    ) : (
                      <span className="text-xs text-cream/30">Sin límite</span>
                    )}
                  </div>

                  {/* Edit controls */}
                  <div className="shrink-0 flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <input
                          ref={inputRef}
                          type="number"
                          min={0}
                          placeholder="Cantidad"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleConfirm(dish); if (e.key === 'Escape') cancelEdit() }}
                          className="w-24 bg-carbon border border-teal/40 rounded-lg px-3 py-1.5 text-sm text-cream text-center focus:outline-none focus:border-teal"
                        />
                        <button
                          onClick={() => handleConfirm(dish)}
                          disabled={isLoading}
                          className="px-3 py-1.5 rounded-lg bg-teal text-carbon text-xs font-semibold hover:bg-teal/80 disabled:opacity-40 transition-colors"
                        >
                          {isLoading ? '...' : 'Confirmar'}
                        </button>
                        <button
                          onClick={cancelEdit}
                          disabled={isLoading}
                          className="px-3 py-1.5 rounded-lg bg-carbon border border-cream/20 text-cream/50 text-xs hover:text-cream disabled:opacity-40 transition-colors"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => startEdit(dish)}
                        className="px-3 py-1.5 rounded-lg bg-carbon border border-cream/20 text-cream/60 text-xs hover:text-cream hover:border-cream/40 transition-colors"
                      >
                        Modificar
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
