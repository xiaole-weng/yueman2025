'use client'
import { statusClass, statusOptions } from '@/lib/sheetConfig'

export function StatusSelect({ value, onChange, disabled }: {
  value?: string | null; onChange: (v: string) => void; disabled?: boolean
}) {
  return (
    <select value={value ?? ''} disabled={disabled} onChange={e => onChange(e.target.value)}
      className={`w-full rounded-md border px-2 py-1 text-sm ${statusClass[value ?? ''] ?? ''}`}>
      <option value="">—</option>
      {statusOptions.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}