import { createClient } from '@/lib/supabase/server'
import { CompaniesClient } from '@/components/backoffice/companies/CompaniesClient'

export default async function CompaniesPage() {
  const supabase = await createClient()

  const { data: companies } = await supabase
    .from('companies')
    .select('*, employees(*)')
    .order('created_at', { ascending: false })

  return <CompaniesClient companies={companies ?? []} />
}
