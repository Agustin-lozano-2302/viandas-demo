'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'

export async function registerEmployee(formData: FormData) {
  const dni = (formData.get('dni') as string).trim().replace(/\D/g, '')
  const fullName = (formData.get('full_name') as string).trim()
  const companyCode = (formData.get('company_code') as string).trim().toUpperCase()
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirm_password') as string

  if (!dni || !fullName || !companyCode || !password) {
    throw new Error('Todos los campos son obligatorios.')
  }
  if (dni.length < 6 || dni.length > 8) {
    throw new Error('El DNI debe tener entre 6 y 8 dígitos.')
  }
  if (password.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.')
  }
  if (password !== confirmPassword) {
    throw new Error('Las contraseñas no coinciden.')
  }

  const supabase = await createClient()
  const admin = createAdminClient()

  // Rule 6: validate company_code → get company
  const { data: company } = await admin
    .from('companies')
    .select('id, name, active')
    .eq('company_code', companyCode)
    .single()

  if (!company) throw new Error('Código de empresa inválido.')
  if (!company.active) throw new Error('La empresa no está activa.')

  // Check DNI not already in this company
  const { data: existing } = await admin
    .from('employees')
    .select('id')
    .eq('dni', dni)
    .eq('company_id', company.id)
    .maybeSingle()

  if (existing) throw new Error('Este DNI ya está registrado en esta empresa.')

  // Create auth user (admin client — no email verification for internal domain)
  const email = `${dni}@employee.viandascorp.internal`

  const { data: authData, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authErr) {
    if (authErr.message.toLowerCase().includes('already registered')) {
      throw new Error('Este DNI ya tiene una cuenta. Iniciá sesión.')
    }
    throw new Error(authErr.message)
  }

  // Create employees row — Rule 3: never hard delete, just active toggle
  const { error: empErr } = await admin.from('employees').insert({
    id: authData.user.id,
    company_id: company.id,
    dni,
    full_name: fullName,
    active: true,
  })

  if (empErr) {
    await admin.auth.admin.deleteUser(authData.user.id)
    throw new Error(empErr.message)
  }

  // Auto sign in after registration
  await supabase.auth.signInWithPassword({ email, password })

  redirect('/app/menu')
}
