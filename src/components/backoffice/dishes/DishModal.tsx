'use client'

import { useRef, useState, useTransition } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DonutChart } from './DonutChart'
import { createDish, updateDish } from '@/app/backoffice/(admin)/dishes/actions'
import type { Dish, DishCategory } from '@/types'

const ALLERGENS = [
  'Lácteos', 'Huevo', 'Mariscos', 'Frutos secos', 'Soja',
  'Sin tacc', 'Vegetariano', 'Vegano', 'Keto', 'Sin lactosa', 'Raw food', 'Sibo',
]

interface DishModalProps {
  dish?: Dish | null
  onClose: () => void
}

type FormState = {
  name: string
  description: string
  photo_url: string
  price: string
  category: DishCategory
  allergen_tags: string[]
  kcal: string
  protein_g: string
  carbs_g: string
  fat_g: string
  protein_pct: string
  vegetables_pct: string
  carbs_pct: string
}

const CATEGORIES = [
  { value: 'MAIN', label: 'Principal' },
  { value: 'DESSERT', label: 'Postre' },
  { value: 'SNACK', label: 'Snack' },
  { value: 'BEVERAGE', label: 'Bebida' },
]

const PRESET_CATEGORY_VALUES = CATEGORIES.map((c) => c.value)

export function DishModal({ dish, onClose }: DishModalProps) {
  const [isPending, startTransition] = useTransition()
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [customTagInput, setCustomTagInput] = useState('')
  const [customCategoryInput, setCustomCategoryInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<FormState>({
    name: dish?.name ?? '',
    description: dish?.description ?? '',
    photo_url: dish?.photo_url ?? '',
    price: dish?.price?.toString() ?? '0',
    category: dish?.category ?? 'MAIN',
    allergen_tags: dish?.allergen_tags ?? [],
    kcal: dish?.kcal?.toString() ?? '',
    protein_g: dish?.protein_g?.toString() ?? '',
    carbs_g: dish?.carbs_g?.toString() ?? '',
    fat_g: dish?.fat_g?.toString() ?? '',
    protein_pct: dish?.protein_pct?.toString() ?? '0',
    vegetables_pct: dish?.vegetables_pct?.toString() ?? '0',
    carbs_pct: dish?.carbs_pct?.toString() ?? '0',
  })

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function toggleAllergen(tag: string) {
    set('allergen_tags',
      form.allergen_tags.includes(tag)
        ? form.allergen_tags.filter((t) => t !== tag)
        : [...form.allergen_tags, tag]
    )
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1 * 1024 * 1024) {
      setError('La imagen no puede superar 1 MB.')
      e.target.value = ''
      return
    }
    setUploading(true)
    const supabase = createClient()
    const ext = file.name.split('.').pop()
    const filename = `${Date.now()}.${ext}`
    const { data, error } = await supabase.storage.from('dish-photos').upload(filename, file, { upsert: true })
    if (!error && data) {
      const { data: urlData } = supabase.storage.from('dish-photos').getPublicUrl(data.path)
      set('photo_url', urlData.publicUrl)
    }
    setUploading(false)
  }

  function pctTotal() {
    return (parseInt(form.protein_pct) || 0) + (parseInt(form.vegetables_pct) || 0) + (parseInt(form.carbs_pct) || 0)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (pctTotal() > 100) {
      setError('La suma de los porcentajes de composición no puede superar el 100%')
      return
    }
    const data = {
      name: form.name,
      description: form.description || null,
      photo_url: form.photo_url || null,
      price: parseFloat(form.price) || 0,
      category: form.category,
      allergen_tags: form.allergen_tags,
      kcal: form.kcal ? parseInt(form.kcal) : null,
      protein_g: form.protein_g ? parseFloat(form.protein_g) : null,
      carbs_g: form.carbs_g ? parseFloat(form.carbs_g) : null,
      fat_g: form.fat_g ? parseFloat(form.fat_g) : null,
      protein_pct: parseInt(form.protein_pct) || 0,
      vegetables_pct: parseInt(form.vegetables_pct) || 0,
      carbs_pct: parseInt(form.carbs_pct) || 0,
    }
    startTransition(async () => {
      const result = dish
        ? await updateDish(dish.id, data)
        : await createDish(data)
      if (result?.error) {
        setError(result.error)
        return
      }
      onClose()
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-surface border border-cream/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-surface border-b border-cream/10 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-cream font-semibold">{dish ? 'Editar plato' : 'Nuevo plato'}</h2>
          <button onClick={onClose} className="text-cream/40 hover:text-cream transition-colors">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-6">
          {/* Photo */}
          <div>
            <label className="block text-xs font-medium text-cream/60 mb-2">Foto</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="h-36 bg-carbon border-2 border-dashed border-cream/20 rounded-xl flex items-center justify-center cursor-pointer hover:border-teal/50 transition-colors overflow-hidden"
            >
              {uploading ? (
                <span className="text-cream/40 text-sm">Subiendo...</span>
              ) : form.photo_url ? (
                <img src={form.photo_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-cream/30 text-sm">Click para subir foto</span>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
          </div>

          {/* Basic info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Nombre</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Ej: Milanesa napolitana"
              />
            </div>
            <div className="col-span-2">
              <Label>Descripción</Label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={2}
                className="w-full bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal resize-none"
                placeholder="Ingredientes principales, observaciones..."
              />
            </div>
            <div>
              <Label>Precio ($)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => set('price', e.target.value)}
              />
            </div>
            <div>
              <Label>Categoría</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {CATEGORIES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => set('category', value)}
                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                      form.category === value
                        ? 'bg-teal text-carbon border-teal font-medium'
                        : 'border-cream/20 text-cream/60 hover:border-cream/40'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {/* Custom category chip */}
                {!PRESET_CATEGORY_VALUES.includes(form.category) && (
                  <span className="flex items-center gap-1 px-3 py-1 rounded-lg text-sm border bg-teal/20 border-teal text-teal">
                    {form.category}
                    <button
                      type="button"
                      onClick={() => set('category', 'MAIN')}
                      className="hover:text-cream transition-colors leading-none"
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>
              {/* Custom category input */}
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const val = customCategoryInput.trim().toUpperCase()
                      if (val) set('category', val)
                      setCustomCategoryInput('')
                    }
                  }}
                  placeholder="Categoría personalizada..."
                  className="flex-1 bg-carbon border border-cream/20 rounded-lg px-3 py-1.5 text-xs text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = customCategoryInput.trim().toUpperCase()
                    if (val) set('category', val)
                    setCustomCategoryInput('')
                  }}
                  className="px-3 py-1.5 text-xs rounded-lg border border-cream/20 text-cream/60 hover:border-cream/40 hover:text-cream transition-colors"
                >
                  + Agregar
                </button>
              </div>
            </div>
          </div>

          {/* Allergens + custom tags */}
          <div>
            <Label>Alérgenos y etiquetas</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {ALLERGENS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleAllergen(tag)}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                    form.allergen_tags.includes(tag)
                      ? 'bg-terracota/20 border-terracota text-terracota'
                      : 'bg-carbon border-cream/20 text-cream/50 hover:border-cream/40'
                  }`}
                >
                  {tag}
                </button>
              ))}
              {/* Custom tags */}
              {form.allergen_tags.filter((t) => !ALLERGENS.includes(t)).map((tag) => (
                <span
                  key={tag}
                  className="flex items-center gap-1 px-3 py-1 rounded-full text-xs border bg-terracota/20 border-terracota text-terracota"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => set('allergen_tags', form.allergen_tags.filter((t) => t !== tag))}
                    className="hover:text-cream transition-colors leading-none"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            {/* Custom tag input */}
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const val = customTagInput.trim()
                    if (val && !form.allergen_tags.includes(val)) {
                      set('allergen_tags', [...form.allergen_tags, val])
                    }
                    setCustomTagInput('')
                  }
                }}
                placeholder="Etiqueta personalizada..."
                className="flex-1 bg-carbon border border-cream/20 rounded-lg px-3 py-1.5 text-xs text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              />
              <button
                type="button"
                onClick={() => {
                  const val = customTagInput.trim()
                  if (val && !form.allergen_tags.includes(val)) {
                    set('allergen_tags', [...form.allergen_tags, val])
                  }
                  setCustomTagInput('')
                }}
                className="px-3 py-1.5 text-xs rounded-lg border border-cream/20 text-cream/60 hover:border-cream/40 hover:text-cream transition-colors"
              >
                + Agregar
              </button>
            </div>
          </div>

          {/* Macros */}
          <div>
            <Label>Información nutricional (por porción)</Label>
            <div className="grid grid-cols-4 gap-3 mt-2">
              {[
                { key: 'kcal' as const, label: 'Kcal', step: '1' },
                { key: 'protein_g' as const, label: 'Proteínas (g)', step: '0.1' },
                { key: 'carbs_g' as const, label: 'Carbohidratos (g)', step: '0.1' },
                { key: 'fat_g' as const, label: 'Grasas (g)', step: '0.1' },
              ].map(({ key, label, step }) => (
                <div key={key}>
                  <label className="block text-xs text-cream/50 mb-1">{label}</label>
                  <Input
                    type="number"
                    min="0"
                    step={step}
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Composition */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Composición (%)</Label>
              <span className={`text-xs ${pctTotal() > 100 ? 'text-terracota' : 'text-cream/40'}`}>
                Total: {pctTotal()}%
              </span>
            </div>
            <div className="flex gap-4 items-center">
              <div className="flex-1 grid grid-cols-3 gap-3">
                {[
                  { key: 'protein_pct' as const, label: 'Proteínas', color: 'text-teal' },
                  { key: 'vegetables_pct' as const, label: 'Vegetales', color: 'text-terracota' },
                  { key: 'carbs_pct' as const, label: 'Hidratos', color: 'text-cream/70' },
                ].map(({ key, label, color }) => (
                  <div key={key}>
                    <label className={`block text-xs mb-1 ${color}`}>{label}</label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={form[key]}
                      onChange={(e) => set(key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
              <DonutChart
                protein={parseInt(form.protein_pct) || 0}
                vegetables={parseInt(form.vegetables_pct) || 0}
                carbs={parseInt(form.carbs_pct) || 0}
                kcal={form.kcal ? parseInt(form.kcal) : null}
                size={88}
              />
            </div>
          </div>

          {error && (
            <p className="text-sm font-semibold text-terracota bg-terracota/10 border border-terracota/30 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="flex gap-3 pt-2 border-t border-cream/10">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg text-sm border border-cream/20 text-cream/60 hover:text-cream hover:border-cream/40 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending || uploading}
              className="flex-1 py-2.5 rounded-lg text-sm bg-teal text-carbon font-semibold hover:bg-teal/80 transition-colors disabled:opacity-50"
            >
              {isPending ? 'Guardando...' : dish ? 'Guardar cambios' : 'Crear plato'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-cream/60 mb-1">{children}</label>
}

function Input({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal ${className}`}
    />
  )
}
