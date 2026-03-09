import { createClient } from '@/lib/supabase/server'
import { MenuPlannerClient } from '@/components/backoffice/menu-planner/MenuPlannerClient'

export default async function MenuPlannerPage() {
  const supabase = await createClient()

  const today = new Date()
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const [{ data: allDishes }, { data: todayMenus }] = await Promise.all([
    supabase.from('dishes').select('*').is('deleted_at', null).order('category').order('name'),
    supabase.from('daily_menus').select('*, dish:dishes(*)').eq('date', todayISO),
  ])

  return (
    <div className="-m-8 h-[calc(100vh-0px)] flex flex-col">
      <div className="px-8 py-5 border-b border-cream/10 shrink-0">
        <h1 className="text-xl font-bold text-cream">Menú Diario</h1>
        <p className="text-sm text-cream/50">Asignación de platos por fecha</p>
      </div>
      <div className="flex-1 overflow-hidden">
        <MenuPlannerClient
          allDishes={allDishes ?? []}
          initialMenus={todayMenus ?? []}
          initialDate={todayISO}
        />
      </div>
    </div>
  )
}
