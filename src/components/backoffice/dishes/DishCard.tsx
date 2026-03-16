import { DonutChart } from './DonutChart'
import type { Dish } from '@/types'

const CATEGORY_LABEL: Record<string, string> = {
  MAIN: 'Principal',
  DESSERT: 'Postre',
}

interface DishCardProps {
  dish: Dish
  onEdit: (dish: Dish) => void
  onDelete: (id: string) => void
  onRestore: (id: string) => void
}

export function DishCard({ dish, onEdit, onDelete, onRestore }: DishCardProps) {
  const deleted = !!dish.deleted_at

  return (
    <div
      className={`bg-surface rounded-xl border transition-colors flex flex-col ${
        deleted ? 'border-cream/5 opacity-50' : 'border-cream/10'
      }`}
    >
      {/* Photo */}
      <div className="aspect-video rounded-t-xl overflow-hidden bg-carbon">
        {dish.photo_url ? (
          <img src={dish.photo_url} alt={dish.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-cream/20 text-xs">
            Sin foto
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs text-teal font-medium">{CATEGORY_LABEL[dish.category]}</span>
            <h3 className="text-cream font-semibold leading-tight">{dish.name}</h3>
           {/*  {dish.description && (
              <p className="text-cream/50 text-xs mt-0.5 line-clamp-2">{dish.description}</p>
            )}
              */}
          </div>
          <span className="text-cream font-bold whitespace-nowrap">
            ${Number(dish.price).toFixed(2)}
          </span>
        </div>

   
        {dish.allergen_tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {dish.allergen_tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 rounded-full bg-terracota/15 text-terracota border border-terracota/30"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Macros + Donut */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-1 min-w-0 grid text-xs gap-y-1" style={{ gridTemplateColumns: '1fr auto' }}>
            <span className="text-cream/50">Kcal</span>
            <span className="text-cream/90 font-medium tabular-nums text-right">{dish.kcal ?? '—'}</span>
            <span className="text-cream/50">Proteínas</span>
            <span className="text-cream/90 font-medium tabular-nums text-right">{dish.protein_g != null ? `${dish.protein_g}g` : '—'}</span>
            <span className="text-cream/50">Carbohidratos</span>
            <span className="text-cream/90 font-medium tabular-nums text-right">{dish.carbs_g != null ? `${dish.carbs_g}g` : '—'}</span>
            <span className="text-cream/50">Grasas</span>
            <span className="text-cream/90 font-medium tabular-nums text-right">{dish.fat_g != null ? `${dish.fat_g}g` : '—'}</span>
          </div>
          <div className="shrink-0">
            <DonutChart
              protein={dish.protein_pct}
              vegetables={dish.vegetables_pct}
              carbs={dish.carbs_pct}
              kcal={dish.kcal}
              size={72}
            />
          </div>
        </div>

        {/* Composition legend */}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-cream/50">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-teal shrink-0" />
            Prot {dish.protein_pct ?? 0}%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-terracota shrink-0" />
            Veg {dish.vegetables_pct ?? 0}%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cream/60 shrink-0" />
            HC {dish.carbs_pct ?? 0}%
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1 border-t border-cream/10 mt-auto">
          {deleted ? (
            <button
              onClick={() => onRestore(dish.id)}
              className="flex-1 text-xs py-1.5 rounded-lg text-teal border border-teal/30 hover:bg-teal/10 transition-colors"
            >
              Restaurar
            </button>
          ) : (
            <>
              <button
                onClick={() => onEdit(dish)}
                className="flex-1 text-xs py-1.5 rounded-lg text-cream/70 border border-cream/20 hover:text-cream hover:border-cream/40 transition-colors"
              >
                Editar
              </button>
              <button
                onClick={() => onDelete(dish.id)}
                className="flex-1 text-xs py-1.5 rounded-lg text-terracota border border-terracota/30 hover:bg-terracota/10 transition-colors"
              >
                Eliminar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

