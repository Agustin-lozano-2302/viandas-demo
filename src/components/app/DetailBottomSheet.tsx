'use client'

import { useEffect, useState } from 'react'
import { DonutChart } from './DonutChart'
import type { Dish } from '@/types'

interface Props {
  dish: Dish | null
  isSelected: boolean
  onSelect: () => void
  onClose: () => void
}

export function DetailBottomSheet({ dish, isSelected, onSelect, onClose }: Props) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (dish) {
      const t = requestAnimationFrame(() => {
        setMounted(true)
        setVisible(true)
      })
      return () => cancelAnimationFrame(t)
    } else {
      const t = setTimeout(() => {
        setVisible(false)
        setTimeout(() => setMounted(false), 300)
      }, 0)
      return () => clearTimeout(t)
    }
  }, [dish])

  if (!mounted || !dish) return null

  const macros = [
    { label: 'Kcal', value: dish.kcal, unit: '' },
    { label: 'Proteínas', value: dish.protein_g, unit: 'g' },
    { label: 'Carbohidratos', value: dish.carbs_g, unit: 'g' },
    { label: 'Grasas', value: dish.fat_g, unit: 'g' },
  ].filter((m) => m.value !== null)

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Sheet */}
      <div
        className={`fixed bottom-0 inset-x-0 z-50 bg-surface rounded-t-3xl transition-transform duration-300 ease-out max-h-[90vh] flex flex-col md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-lg md:rounded-3xl md:bottom-8 ${visible ? 'translate-y-0' : 'translate-y-full'}`}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-cream/20" />
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto flex-1 pb-36">
          {/* Photo */}
          {dish.photo_url ? (
            <div className="aspect-video w-full overflow-hidden">
              <img src={dish.photo_url} alt={dish.name} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="aspect-video w-full bg-carbon flex items-center justify-center text-cream/20">
              Sin foto
            </div>
          )}

          <div className="px-5 py-5 flex flex-col gap-5">
            {/* Name + price */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs text-teal font-medium">
                  {dish.category === 'MAIN' ? 'Plato Principal' : 'Postre'}
                </span>
                <h2 className="text-xl font-bold text-cream leading-tight">{dish.name}</h2>
              </div>
              <img src="/logo.svg" alt="Viandas Corp" className="w-9 h-9 shrink-0" />
            </div>

            {/* Description */}
            {dish.description && (
              <p className="text-cream/60 text-sm leading-relaxed">{dish.description}</p>
            )}

            {/* Allergens */}
            {dish.allergen_tags.length > 0 && (
              <div>
                <p className="text-xs font-medium text-cream/40 mb-2 uppercase tracking-wide">Alérgenos</p>
                <div className="flex flex-wrap gap-2">
                  {dish.allergen_tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2.5 py-1 rounded-full bg-terracota/15 text-terracota border border-terracota/30"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Nutrition */}
            {(dish.kcal || dish.protein_pct || dish.vegetables_pct || dish.carbs_pct) ? (
              <div>
                <p className="text-xs font-medium text-cream/40 mb-3 uppercase tracking-wide">Información Nutricional</p>
                <div className="flex items-center gap-4">
                  <DonutChart
                    protein={dish.protein_pct}
                    vegetables={dish.vegetables_pct}
                    carbs={dish.carbs_pct}
                    kcal={dish.kcal}
                    size={100}
                  />
                  <div className="flex-1">
                    {macros.map(({ label, value, unit }) => (
                      <div key={label} className="flex justify-between py-2 border-b border-cream/10 last:border-0">
                        <span className="text-sm text-cream/50">{label}</span>
                        <span className="text-sm font-semibold text-cream">{value}{unit}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Composition legend */}
                <div className="flex gap-4 mt-3">
                  {[
                    { label: `Proteínas ${dish.protein_pct}%`, color: 'bg-teal' },
                    { label: `Vegetales ${dish.vegetables_pct}%`, color: 'bg-terracota' },
                    { label: `Hidratos ${dish.carbs_pct}%`, color: 'bg-cream/60' },
                  ].map(({ label, color }) => (
                    <span key={label} className="flex items-center gap-1.5 text-xs text-cream/50">
                      <span className={`w-2 h-2 rounded-full ${color} shrink-0`} />
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Fixed action buttons */}
        <div className="absolute inset-x-0 bottom-0 bg-surface border-t border-cream/10 px-5 py-4 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl border border-cream/20 text-cream/60 text-sm font-medium hover:border-cream/40 transition-colors"
          >
            Cerrar
          </button>
          <button
            onClick={() => { onSelect(); onClose() }}
            className={`flex-1 py-3 rounded-2xl text-sm font-semibold transition-colors ${
              isSelected
                ? 'bg-terracota/20 border border-terracota text-terracota'
                : 'bg-teal text-carbon hover:bg-teal/80'
            }`}
          >
            {isSelected ? 'Deseleccionar' : 'Seleccionar'}
          </button>
        </div>
      </div>
    </>
  )
}
