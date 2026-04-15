import { createClient } from '@/lib/supabase/server'
import { InventoryClient } from '@/components/backoffice/inventory/InventoryClient'
import type { Dish } from '@/types'

export default async function InventoryPage() {
  const supabase = await createClient()
  const { data: dishes } = await supabase
    .from('dishes')
    .select('*')
    .is('deleted_at', null)
    .order('category')
    .order('name')

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-cream">Inventario</h1>
        <p className="text-sm text-cream/50">
          Definí el stock disponible por plato. Sin límite = ilimitado.
        </p>
      </div>
      <InventoryClient dishes={(dishes ?? []) as Dish[]} />
    </div>
  )
}
