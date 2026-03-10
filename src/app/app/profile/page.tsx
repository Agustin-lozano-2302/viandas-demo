import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProfileClient } from '@/components/app/ProfileClient'

export default async function ProfilePage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/app/login')

  const { data: employee } = await supabase
    .from('employees')
    .select('full_name, dni, company:companies(name)')
    .eq('id', user.id)
    .single()

  if (!employee) redirect('/app/login')

  const company = (Array.isArray(employee.company) ? employee.company[0] : employee.company) as { name: string } | null

  return (
    <ProfileClient
      fullName={employee.full_name}
      dni={employee.dni}
      companyName={company?.name ?? ''}
    />
  )
}
