'use client'

import { useState, useTransition } from 'react'
import { saveLogisticsConfig } from '@/app/backoffice/(admin)/logistics/actions'
import type { LogisticsConfig } from '@/types'

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

interface Props {
  configs: LogisticsConfig[]
}

export function LogisticsClient({ configs: initial }: Props) {
  const [configs, setConfigs] = useState(initial)
  const [isPending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function update(id: string, patch: Partial<LogisticsConfig>) {
    setConfigs((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
    setSaved(false)
  }

  function handleSave() {
    setError(null)
    startTransition(async () => {
      try {
        await saveLogisticsConfig(
          configs.map(({ id, cutoff_time, is_operational }) => ({ id, cutoff_time, is_operational }))
        )
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error al guardar')
      }
    })
  }

  // Sort Mon→Sun (1..6, then 0)
  const sorted = [...configs].sort((a, b) => {
    const normalize = (d: number) => (d === 0 ? 7 : d)
    return normalize(a.day_of_week) - normalize(b.day_of_week)
  })

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-cream">Configuración Logística</h1>
          <p className="text-sm text-cream/50">Horarios de corte y días operativos</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isPending}
          className="px-5 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors disabled:opacity-50"
        >
          {isPending ? 'Guardando...' : saved ? '✓ Guardado' : 'Guardar'}
        </button>
      </div>

      {error && (
        <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-4 py-2 rounded-lg mb-4">
          {error}
        </p>
      )}

      <div className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
        <div className="grid grid-cols-3 gap-0 px-5 py-3 border-b border-cream/10 text-xs font-medium text-cream/40 uppercase tracking-wide">
          <span>Día</span>
          <span className="text-center">Operativo</span>
          <span className="text-right">Hora de corte</span>
        </div>

        {sorted.map((config, idx) => (
          <div
            key={config.id}
            className={`grid grid-cols-3 items-center gap-0 px-5 py-4 ${
              idx !== sorted.length - 1 ? 'border-b border-cream/10' : ''
            }`}
          >
            <span
              className={`text-sm font-medium ${
                config.is_operational ? 'text-cream' : 'text-cream/40'
              }`}
            >
              {DAY_NAMES[config.day_of_week]}
            </span>

            <div className="flex justify-center">
              <button
                onClick={() => update(config.id, { is_operational: !config.is_operational })}
                className={`relative w-10 h-6 rounded-full transition-colors overflow-hidden ${
                  config.is_operational ? 'bg-teal' : 'bg-cream/20'
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    config.is_operational ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex justify-end">
              <input
                type="time"
                value={config.cutoff_time.slice(0, 5)}
                disabled={!config.is_operational}
                onChange={(e) => update(config.id, { cutoff_time: e.target.value + ':00' })}
                className="bg-carbon border border-cream/20 rounded-lg px-3 py-1.5 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal disabled:opacity-30 disabled:cursor-not-allowed"
              />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-cream/30 mt-4">
        Los pedidos recibidos después del horario de corte quedan pendientes para el siguiente día operativo.
      </p>
    </div>
  )
}
