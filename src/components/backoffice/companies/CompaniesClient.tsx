'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createCompany, toggleCompanyActive, toggleEmployeeActive, deleteEmployee } from '@/app/backoffice/(admin)/companies/actions'
import type { Company, Employee } from '@/types'

interface Props {
  companies: (Company & { employees: Employee[] })[]
}

export function CompaniesClient({ companies }: Props) {
  const router = useRouter()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showNewCompany, setShowNewCompany] = useState(false)
  const [newCompanyName, setNewCompanyName] = useState('')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')

  function copyCode(code: string) {
    navigator.clipboard.writeText(code)
    setCopied(code)
    setTimeout(() => setCopied(null), 2000)
  }

  function handleCreateCompany() {
    if (!newCompanyName.trim()) return
    setError(null)
    startTransition(async () => {
      const result = await createCompany(newCompanyName.trim())
      if (result?.error) {
        setError(result.error)
        return
      }
      setNewCompanyName('')
      setShowNewCompany(false)
      router.refresh()
    })
  }

  function handleToggleActive(id: string, active: boolean) {
    startTransition(async () => {
      const result = await toggleCompanyActive(id, !active)
      if (result?.error) {
        setError(result.error)
        return
      }
      router.refresh()
    })
  }

  function handleToggleEmployee(id: string, active: boolean) {
    startTransition(async () => {
      const result = await toggleEmployeeActive(id, !active)
      if (result?.error) {
        setError(result.error)
        return
      }
      router.refresh()
    })
  }

  function handleDeleteEmployee(id: string) {
    startTransition(async () => {
      const result = await deleteEmployee(id)
      if (result?.error) {
        setError(result.error)
        return
      }
      setConfirmDelete(null)
      router.refresh()
    })
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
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

      {/* Filter pills */}
      <div className="flex gap-2 mb-5">
        {([['ALL', 'Todas'], ['ACTIVE', 'Activas'], ['INACTIVE', 'Inactivas']] as const).map(([val, label]) => (
          <button
            key={val}
            onClick={() => setActiveFilter(val)}
            className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
              activeFilter === val
                ? 'bg-teal text-carbon border-teal font-semibold'
                : 'border-cream/20 text-cream/60 hover:border-cream/40'
            }`}
          >
            {label}
          </button>
        ))}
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
            {error && <p className="text-xs font-semibold text-terracota mb-3">{error}</p>}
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

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative bg-surface border border-cream/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-cream font-semibold mb-2">¿Eliminar empleado?</h2>
            <p className="text-sm text-cream/50 mb-5">Esta acción no se puede deshacer. Se eliminará el usuario y su acceso.</p>
            {error && <p className="text-xs font-semibold text-terracota mb-3">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={() => { setConfirmDelete(null); setError(null) }}
                className="flex-1 py-2 rounded-lg text-sm border border-cream/20 text-cream/60 hover:text-cream transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDeleteEmployee(confirmDelete)}
                disabled={isPending}
                className="flex-1 py-2 rounded-lg text-sm bg-terracota text-white font-semibold hover:bg-terracota/80 transition-colors disabled:opacity-50"
              >
                {isPending ? '...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Companies list */}
      <div className="flex flex-col gap-3">
        {companies.filter((c) => {
          if (activeFilter === 'ACTIVE') return c.active
          if (activeFilter === 'INACTIVE') return !c.active
          return true
        }).map((company) => {
          const isExpanded = expandedId === company.id
          return (
            <div key={company.id} className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
              {/* Company row */}
              <div className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-cream/40">Nombre:</span>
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
                      {company.employees.length} empleado{company.employees.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggleActive(company.id, company.active)}
                    disabled={isPending}
                    className={`relative w-10 h-6 rounded-full transition-colors ${
                      company.active ? 'bg-teal' : 'bg-cream/20'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        company.active ? 'translate-x-4' : 'translate-x-0'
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
                  {/* Employee list */}
                  {company.employees.length === 0 ? (
                    <p className="text-xs text-cream/30 py-2">Sin empleados registrados.</p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {company.employees.map((emp) => (
                        <div key={emp.id} className="flex items-center gap-3 py-2 border-b border-cream/5 last:border-0">
                          <div className="flex-1 flex items-center gap-3 min-w-0">
                            <div className="min-w-0">
                              <span className="text-sm text-cream block truncate">{emp.full_name}</span>
                              <span className="text-xs text-cream/30">···{emp.dni.slice(-3)}</span>
                            </div>
                            {!emp.active && (
                              <span className="text-xs px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota shrink-0">Bloqueado</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {/* Block/Unblock toggle */}
                            <button
                              onClick={() => handleToggleEmployee(emp.id, emp.active)}
                              disabled={isPending}
                              title={emp.active ? 'Bloquear acceso' : 'Desbloquear acceso'}
                              className={`relative w-8 h-5 rounded-full transition-colors ${
                                emp.active ? 'bg-teal' : 'bg-cream/20'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                  emp.active ? 'translate-x-3' : 'translate-x-0'
                                }`}
                              />
                            </button>
                            {/* Delete */}
                            <button
                              onClick={() => setConfirmDelete(emp.id)}
                              disabled={isPending}
                              title="Eliminar empleado"
                              className="w-6 h-6 flex items-center justify-center rounded text-cream/30 hover:text-terracota hover:bg-terracota/10 transition-colors"
                            >
                              <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                                <path fillRule="evenodd" d="M5 3.25V4H2.75a.75.75 0 0 0 0 1.5h.3l.815 8.15A1.5 1.5 0 0 0 5.357 15h5.285a1.5 1.5 0 0 0 1.493-1.35l.815-8.15h.3a.75.75 0 0 0 0-1.5H11v-.75A2.25 2.25 0 0 0 8.75 1h-1.5A2.25 2.25 0 0 0 5 3.25Zm2.25-.75a.75.75 0 0 0-.75.75V4h3v-.75a.75.75 0 0 0-.75-.75h-1.5ZM6.05 6a.75.75 0 0 1 .787.713l.275 5.5a.75.75 0 0 1-1.498.075l-.275-5.5A.75.75 0 0 1 6.05 6Zm3.9 0a.75.75 0 0 1 .712.787l-.275 5.5a.75.75 0 0 1-1.498-.075l.275-5.5a.75.75 0 0 1 .786-.711Z" clipRule="evenodd" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {companies.filter((c) => {
          if (activeFilter === 'ACTIVE') return c.active
          if (activeFilter === 'INACTIVE') return !c.active
          return true
        }).length === 0 && (
          <div className="text-center py-16 text-cream/30">
            {companies.length === 0
              ? <><p>No hay empresas registradas aún.</p><p className="text-sm mt-1">Creá la primera empresa para comenzar.</p></>
              : <p>No hay empresas {activeFilter === 'ACTIVE' ? 'activas' : 'inactivas'}.</p>
            }
          </div>
        )}
      </div>
    </div>
  )
}
