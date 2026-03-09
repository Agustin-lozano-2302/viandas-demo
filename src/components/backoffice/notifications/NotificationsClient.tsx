'use client'

import { useState, useTransition } from 'react'
import { saveNotificationSettings } from '@/app/backoffice/(admin)/notifications/actions'
import type { NotificationSettings, NotificationLog } from '@/types'

const TEMPLATES = [
  {
    key: 'template_order_confirmed' as const,
    label: 'Pedido confirmado',
    hint: 'Se envía cuando el empleado confirma su pedido',
  },
  {
    key: 'template_order_reminder' as const,
    label: 'Recordatorio de pedido',
    hint: 'Se envía antes del horario de corte si el empleado no pidió',
  },
  {
    key: 'template_order_delivered' as const,
    label: 'Pedido entregado',
    hint: 'Se envía cuando el pedido es marcado como entregado',
  },
]

const VARIABLES = ['{{nombre}}', '{{menu_dia}}', '{{hora_corte}}', '{{precio_total}}']

const STATUS_STYLES: Record<string, string> = {
  SENT: 'bg-cream/10 text-cream/70',
  DELIVERED: 'bg-teal/20 text-teal',
  READ: 'bg-teal/30 text-teal font-medium',
  FAILED: 'bg-terracota/20 text-terracota',
}

interface Props {
  settings: NotificationSettings
  logs: (NotificationLog & { employee?: { full_name: string; dni: string } | null })[]
}

export function NotificationsClient({ settings, logs }: Props) {
  const [form, setForm] = useState({
    enabled: settings.enabled,
    template_order_confirmed: settings.template_order_confirmed,
    template_order_reminder: settings.template_order_reminder,
    template_order_delivered: settings.template_order_delivered,
  })
  const [isPending, startTransition] = useTransition()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'templates' | 'log'>('templates')

  function set<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setSaved(false)
  }

  function insertVariable(templateKey: keyof typeof form, variable: string) {
    const textarea = document.getElementById(templateKey) as HTMLTextAreaElement | null
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const current = form[templateKey] as string
    const updated = current.slice(0, start) + variable + current.slice(end)
    set(templateKey, updated as typeof form[typeof templateKey])
    setTimeout(() => {
      textarea.focus()
      textarea.selectionStart = textarea.selectionEnd = start + variable.length
    }, 0)
  }

  function handleSave() {
    setError(null)
    startTransition(async () => {
      try {
        await saveNotificationSettings(settings.id, form)
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error al guardar')
      }
    })
  }

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-cream">Notificaciones WhatsApp</h1>
          <p className="text-sm text-cream/50">Configurá los mensajes automáticos a empleados</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Global toggle */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-cream/60">{form.enabled ? 'Activo' : 'Inactivo'}</span>
            <button
              onClick={() => set('enabled', !form.enabled)}
              className={`relative w-12 h-7 rounded-full transition-colors ${
                form.enabled ? 'bg-teal' : 'bg-cream/20'
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  form.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <button
            onClick={handleSave}
            disabled={isPending}
            className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors disabled:opacity-50"
          >
            {isPending ? 'Guardando...' : saved ? '✓ Guardado' : 'Guardar'}
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-4 py-2 rounded-lg mb-4">
          {error}
        </p>
      )}

      {/* Status banner */}
      {!form.enabled && (
        <div className="bg-terracota/10 border border-terracota/30 rounded-xl px-4 py-3 mb-6 flex items-center gap-3">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-terracota shrink-0">
            <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <p className="text-sm text-terracota">
            Las notificaciones están desactivadas. Activalas para comenzar a enviar mensajes automáticos.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-0 mb-6 border-b border-cream/10">
        {(['templates', 'log'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-3 text-sm border-b-2 transition-colors -mb-px ${
              activeTab === tab
                ? 'border-teal text-teal font-medium'
                : 'border-transparent text-cream/50 hover:text-cream'
            }`}
          >
            {tab === 'templates' ? 'Plantillas' : `Registro (${logs.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'templates' ? (
        <div className="flex flex-col gap-6">
          {/* Variable chips */}
          <div className="bg-surface border border-cream/10 rounded-xl p-4">
            <p className="text-xs font-medium text-cream/50 mb-3 uppercase tracking-wide">Variables disponibles</p>
            <div className="flex flex-wrap gap-2">
              {VARIABLES.map((v) => (
                <code
                  key={v}
                  className="text-xs font-mono bg-carbon border border-teal/30 text-teal px-2 py-1 rounded-lg"
                >
                  {v}
                </code>
              ))}
            </div>
          </div>

          {TEMPLATES.map(({ key, label, hint }) => (
            <div key={key} className="bg-surface border border-cream/10 rounded-xl p-5">
              <div className="flex items-start justify-between mb-1">
                <h3 className="text-sm font-semibold text-cream">{label}</h3>
              </div>
              <p className="text-xs text-cream/40 mb-3">{hint}</p>

              {/* Quick insert buttons */}
              <div className="flex flex-wrap gap-1.5 mb-2">
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVariable(key, v)}
                    className="text-xs font-mono px-2 py-0.5 rounded bg-carbon border border-cream/20 text-cream/50 hover:border-teal/50 hover:text-teal transition-colors"
                  >
                    + {v}
                  </button>
                ))}
              </div>

              <textarea
                id={key}
                value={form[key]}
                onChange={(e) => set(key, e.target.value)}
                rows={3}
                className="w-full bg-carbon border border-cream/20 rounded-lg px-3 py-2.5 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal resize-none font-mono"
              />

              {/* Preview */}
              <div className="mt-2 bg-carbon/50 border border-cream/10 rounded-lg px-3 py-2">
                <p className="text-xs text-cream/30 mb-1">Vista previa</p>
                <p className="text-xs text-cream/70">
                  {(form[key] as string)
                    .replace('{{nombre}}', 'Juan García')
                    .replace('{{menu_dia}}', 'Milanesa napolitana')
                    .replace('{{hora_corte}}', '11:00')
                    .replace('{{precio_total}}', '850.00')}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Log */
        <div className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
          {logs.length === 0 ? (
            <div className="py-16 text-center text-cream/30">
              <p>Sin mensajes enviados aún.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cream/10">
                  <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Empleado</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Plantilla</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Estado</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => (
                  <tr
                    key={log.id}
                    className={i !== logs.length - 1 ? 'border-b border-cream/10' : ''}
                    title={log.error_message ?? log.message}
                  >
                    <td className="px-5 py-3">
                      <p className="text-cream text-sm">{log.employee?.full_name ?? '—'}</p>
                      <p className="text-cream/40 text-xs font-mono">{log.employee?.dni}</p>
                    </td>
                    <td className="px-5 py-3 text-cream/60">{log.template_name}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[log.status] ?? ''}`}>
                        {log.status}
                      </span>
                      {log.error_message && (
                        <p className="text-xs text-terracota mt-0.5 truncate max-w-32" title={log.error_message}>
                          {log.error_message}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-cream/40 text-xs whitespace-nowrap">
                      {new Date(log.sent_at).toLocaleString('es-AR', {
                        day: '2-digit', month: '2-digit',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
