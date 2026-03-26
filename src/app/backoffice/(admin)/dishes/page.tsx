'use client'

import { useEffect, useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DishCard } from '@/components/backoffice/dishes/DishCard'
import { DishModal } from '@/components/backoffice/dishes/DishModal'
import { softDeleteDish, restoreDish } from './actions'
import type { Dish } from '@/types'

const CATEGORY_LABELS: Record<string, string> = {
  MAIN: 'Principal',
  DESSERT: 'Postre',
  SNACK: 'Snack',
  BEVERAGE: 'Bebida',
}

export default function DishesPage() {
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loading, setLoading] = useState(true)
  const [showDeleted, setShowDeleted] = useState(false)
  const [modalDish, setModalDish] = useState<Dish | null | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  async function fetchDishes() {
    const supabase = createClient()
    const { data } = await supabase
      .from('dishes')
      .select('*')
      .order('created_at', { ascending: false })
    setDishes(data ?? [])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void fetchDishes() }, [])

  function handleEdit(dish: Dish) { setModalDish(dish) }
  function handleNew() { setModalDish(null) }
  function handleCloseModal() {
    setModalDish(undefined)
    fetchDishes()
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await softDeleteDish(id)
      if (result?.error) { setError(result.error); return }
      setError(null)
      fetchDishes()
    })
  }

  function handleRestore(id: string) {
    startTransition(async () => {
      const result = await restoreDish(id)
      if (result?.error) { setError(result.error); return }
      setError(null)
      fetchDishes()
    })
  }

  const visible = dishes
    .filter((d) => showDeleted || !d.deleted_at)
    .filter((d) => !categoryFilter || d.category === categoryFilter)
    .filter((d) => !search || d.name.toLowerCase().includes(search.toLowerCase()))

  const categories = [...new Set(dishes.map((d) => d.category))]

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-cream">Catálogo de platos</h1>
          <p className="text-sm text-cream/50">{visible.length} platos</p>
        </div>
        <button
          onClick={handleNew}
          className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors"
        >
          + Nuevo plato
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <svg viewBox="0 0 20 20" fill="currentColor" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30">
            <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar plato..."
            className="w-full bg-surface border border-cream/20 rounded-lg pl-9 pr-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>

        {/* Category filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCategoryFilter('')}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
              categoryFilter === '' ? 'bg-teal text-carbon border-teal font-semibold' : 'border-cream/20 text-cream/60 hover:border-cream/40'
            }`}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat === categoryFilter ? '' : cat)}
              className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                categoryFilter === cat ? 'bg-teal text-carbon border-teal font-semibold' : 'border-cream/20 text-cream/60 hover:border-cream/40'
              }`}
            >
              {CATEGORY_LABELS[cat] ?? cat}
            </button>
          ))}
        </div>

        {/* Show deleted toggle */}
        <label className="flex items-center gap-2 text-sm text-cream/50 cursor-pointer ml-auto">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(e) => setShowDeleted(e.target.checked)}
            className="accent-teal"
          />
          Mostrar eliminados
        </label>
      </div>

      {error && (
        <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-4 py-2 rounded-lg mb-4">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24 text-cream/30">Cargando...</div>
      ) : visible.length === 0 ? (
        <div className="text-center py-24 text-cream/30">
          <p>{search || categoryFilter ? 'Sin resultados para la búsqueda.' : 'No hay platos aún.'}</p>
          {!search && !categoryFilter && (
            <button onClick={handleNew} className="mt-3 text-teal text-sm hover:underline">
              Crear el primer plato
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {visible.map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onRestore={handleRestore}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {modalDish !== undefined && (
        <DishModal dish={modalDish} onClose={handleCloseModal} />
      )}
    </div>
  )
}
