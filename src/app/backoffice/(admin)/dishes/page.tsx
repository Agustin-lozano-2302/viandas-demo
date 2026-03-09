'use client'

import { useEffect, useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DishCard } from '@/components/backoffice/dishes/DishCard'
import { DishModal } from '@/components/backoffice/dishes/DishModal'
import { softDeleteDish, restoreDish } from './actions'
import type { Dish } from '@/types'

export default function DishesPage() {
  const [dishes, setDishes] = useState<Dish[]>([])
  const [loading, setLoading] = useState(true)
  const [showDeleted, setShowDeleted] = useState(false)
  const [modalDish, setModalDish] = useState<Dish | null | undefined>(undefined)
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
      await softDeleteDish(id)
      fetchDishes()
    })
  }

  function handleRestore(id: string) {
    startTransition(async () => {
      await restoreDish(id)
      fetchDishes()
    })
  }

  const visible = dishes.filter((d) => showDeleted || !d.deleted_at)

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-cream">Catálogo de platos</h1>
          <p className="text-sm text-cream/50">{visible.length} platos</p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-cream/50 cursor-pointer">
            <input
              type="checkbox"
              checked={showDeleted}
              onChange={(e) => setShowDeleted(e.target.checked)}
              className="accent-teal"
            />
            Mostrar eliminados
          </label>
          <button
            onClick={handleNew}
            className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors"
          >
            + Nuevo plato
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-cream/30">Cargando...</div>
      ) : visible.length === 0 ? (
        <div className="text-center py-24 text-cream/30">
          <p>No hay platos aún.</p>
          <button onClick={handleNew} className="mt-3 text-teal text-sm hover:underline">
            Crear el primer plato
          </button>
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
