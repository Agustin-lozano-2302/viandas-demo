'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export async function createCompany(name: string) {
  const adminClient = createAdminClient()
  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
  let company_code = generateCode()

  // Ensure uniqueness
  const { data: existing } = await adminClient.from('companies').select('company_code').eq('company_code', company_code)
  if (existing && existing.length > 0) company_code = generateCode()

  const { error } = await adminClient.from('companies').insert({ name, slug, company_code })
  if (error) {
    if (error.message.includes('duplicate') || error.message.includes('unique')) {
      return { error: 'Ya existe una empresa con ese nombre.' }
    }
    return { error: 'Error al crear la empresa. Intentá de nuevo.' }
  }
  revalidatePath('/backoffice/companies')
}

export async function toggleCompanyActive(id: string, active: boolean) {
  const adminClient = createAdminClient()
  const { error } = await adminClient.from('companies').update({ active }).eq('id', id)
  if (error) return { error: 'Error al actualizar el estado de la empresa.' }
  revalidatePath('/backoffice/companies')
}

export async function addEmployee(company_id: string, dni: string, full_name: string) {
  const adminClient = createAdminClient()

  // Create auth user with DNI-based email
  const email = `${dni}@employee.viandascorp.internal`
  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password: dni, // Temporary password = DNI; employee should change on first login
    email_confirm: true,
  })
  if (authError) {
    if (authError.message.toLowerCase().includes('already registered')) {
      return { error: 'Este DNI ya tiene una cuenta registrada.' }
    }
    return { error: 'No se pudo crear el usuario. Intentá de nuevo.' }
  }

  // Create employees row
  const supabase = await createClient()
  const { error } = await supabase
    .from('employees')
    .insert({ id: authData.user.id, company_id, dni, full_name })
  if (error) {
    // Rollback: delete auth user
    await adminClient.auth.admin.deleteUser(authData.user.id)
    if (error.message.includes('duplicate') || error.message.includes('unique')) {
      return { error: 'Este DNI ya está registrado en esta empresa.' }
    }
    return { error: 'No se pudo agregar el empleado. Intentá de nuevo.' }
  }

  revalidatePath('/backoffice/companies')
}

export async function toggleEmployeeActive(id: string, active: boolean) {
  const adminClient = createAdminClient()
  const { error } = await adminClient.from('employees').update({ active }).eq('id', id)
  if (error) return { error: 'Error al actualizar el estado del empleado.' }
  revalidatePath('/backoffice/companies')
}

export async function deleteEmployee(id: string) {
  const adminClient = createAdminClient()
  const { error: empErr } = await adminClient.from('employees').delete().eq('id', id)
  if (empErr) return { error: 'Error al eliminar el empleado. Intentá de nuevo.' }
  await adminClient.auth.admin.deleteUser(id)
}
