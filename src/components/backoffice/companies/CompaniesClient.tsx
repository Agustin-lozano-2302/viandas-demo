'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createCompany, toggleCompanyActive, addEmployee, toggleEmployeeActive } from '@/app/backoffice/(admin)/companies/actions'
import type { Company, Employee } from '@/types'

interface Props {
  companies: (Company & { employees: Employee[] })[]
}

export function CompaniesClient({ companies }: Props) {
  const router = useRouter()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showNewCompany, setShowNewCompany] = useState(false)
  const [newCompanyName, setNewCompanyName] = useState('')
  const [addEmployeeFor, setAddEmployeeFor] = useState<string | null>(null)
  const [empDni, setEmpDni] = useState('')
  const [empName, setEmpName] = useState('')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  function copyCode(code: string) {
    navigator.clipboard.writeText(code)
    setCopied(code)
    setTimeout(() => setCopied(null), 2000)
  }

  function handleCreateCompany() {
    if (!newCompanyName.trim()) return
    setError(null)
    startTransition(async () => {
      try {
        await createCompany(newCompanyName.trim())
        setNewCompanyName('')
        setShowNewCompany(false)
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error')
      }
    })
  }

  function handleToggleActive(id: string, active: boolean) {
    startTransition(async () => {
      await toggleCompanyActive(id, !active)
      router.refresh()
    })
  }

  function handleAddEmployee(company_id: string) {
    if (!empDni.trim() || !empName.trim()) return
    setError(null)
    startTransition(async () => {
      try {
        await addEmployee(company_id, empDni.trim(), empName.trim())
        setEmpDni('')
        setEmpName('')
        setAddEmployeeFor(null)
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error al crear empleado')
      }
    })
  }

  function handleToggleEmployee(id: string, active: boolean) {
    startTransition(async () => {
      await toggleEmployeeActive(id, !active)
      router.refresh()
    })
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-cream">Empresas</h1>
          <p className="text-sm text-cream/50">{companies.length} empresas registradas</p>
        </div>
        <button
          onClick={() => setShowNewCompany(true)}
          className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors"
        >
          + Nueva empresa
        </button>
      </div>

      {/* New company modal */}
      {showNewCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowNewCompany(false)} />
          <div className="relative bg-surface border border-cream/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-cream font-semibold mb-4">Nueva empresa</h2>
            <input
              type="text"
              autoFocus
              placeholder="Nombre de la empresa"
              value={newCompanyName}
              onChange={(e) => setNewCompanyName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCompany()}
              className="w-full bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal mb-4"
            />
            {error && <p className="text-xs text-terracota mb-3">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={() => setShowNewCompany(false)}
                className="flex-1 py-2 rounded-lg text-sm border border-cream/20 text-cream/60 hover:text-cream transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateCompany}
                disabled={isPending}
                className="flex-1 py-2 rounded-lg text-sm bg-teal text-carbon font-semibold hover:bg-teal/80 transition-colors disabled:opacity-50"
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Companies list */}
      <div className="flex flex-col gap-3">
        {companies.map((company) => {
          const isExpanded = expandedId === company.id
          return (
            <div key={company.id} className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
              {/* Company row */}
              <div className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className="text-cream font-medium">{company.name}</h3>
                    {!company.active && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-terracota/20 text-terracota">Inactiva</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 mt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-cream/40">Código:</span>
                      <code className="text-xs font-mono bg-carbon px-2 py-0.5 rounded text-teal">
                        {company.company_code ?? '—'}
                      </code>
                      {company.company_code && (
                        <button
                          onClick={() => copyCode(company.company_code!)}
                          className="text-xs text-cream/30 hover:text-teal transition-colors"
                        >
                          {copied === company.company_code ? '✓' : 'copiar'}
                        </button>
                      )}
                    </div>
                    <span className="text-xs text-cream/40">
                      {company.employees.length} empleados
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggleActive(company.id, company.active)}
                    disabled={isPending}
                    className={`relative w-10 h-6 rounded-full transition-colors overflow-hidden ${
                      company.active ? 'bg-teal' : 'bg-cream/20'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        company.active ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : company.id)}
                    className="text-cream/40 hover:text-cream transition-colors text-sm px-2"
                  >
                    {isExpanded ? '▲' : '▼'}
                  </button>
                </div>
              </div>

              {/* Employees expanded */}
              {isExpanded && (
                <div className="border-t border-cream/10 px-5 py-4 bg-carbon/30">
                  {/* Add employee form */}
                  {addEmployeeFor === company.id ? (
                    <div className="flex gap-3 mb-4">
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="DNI"
                        value={empDni}
                        onChange={(e) => setEmpDni(e.target.value.replace(/\D/g, ''))}
                        className="w-32 bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
                      />
                      <input
                        type="text"
                        placeholder="Nombre completo"
                        value={empName}
                        onChange={(e) => setEmpName(e.target.value)}
                        className="flex-1 bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
                      />
                      <button
                        onClick={() => handleAddEmployee(company.id)}
                        disabled={isPending}
                        className="px-3 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors disabled:opacity-50"
                      >
                        {isPending ? '...' : 'Agregar'}
                      </button>
                      <button
                        onClick={() => { setAddEmployeeFor(null); setEmpDni(''); setEmpName('') }}
                        className="px-3 py-2 text-cream/40 hover:text-cream transition-colors text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setAddEmployeeFor(company.id)}
                      className="text-xs text-teal hover:text-teal/70 transition-colors mb-3"
                    >
                      + Agregar empleado por DNI
                    </button>
                  )}

                  {error && addEmployeeFor === company.id && (
                    <p className="text-xs text-terracota mb-3">{error}</p>
                  )}

                  {/* Employee list */}
                  {company.employees.length === 0 ? (
                    <p className="text-xs text-cream/30 py-2">Sin empleados registrados.</p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {company.employees.map((emp) => (
                        <div key={emp.id} className="flex items-center gap-3 py-2 border-b border-cream/5 last:border-0">
                          <div className="flex-1 flex items-center gap-3">
                            <code className="text-xs font-mono text-cream/50 w-24">{emp.dni}</code>
                            <span className="text-sm text-cream">{emp.full_name}</span>
                          </div>
                          <button
                            onClick={() => handleToggleEmployee(emp.id, emp.active)}
                            disabled={isPending}
                            className={`relative w-8 h-5 rounded-full transition-colors overflow-hidden ${
                              emp.active ? 'bg-teal' : 'bg-cream/20'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                emp.active ? 'translate-x-3.5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {companies.length === 0 && (
          <div className="text-center py-16 text-cream/30">
            <p>No hay empresas registradas aún.</p>
            <p className="text-sm mt-1">Creá la primera empresa para comenzar.</p>
          </div>
        )}
      </div>
    </div>
  )
}
