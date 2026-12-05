'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Col } from '@/lib/sheetConfig'
import { StatusSelect } from './StatusSelect'

type Row = Record<string, any> & { id: number; version: number; cellStyles?: Record<string, string>; customData?: Record<string, any> }

export function EditableTable({ sheetKey, cols, initialRows, readOnly }: {
  sheetKey: string; cols: Col[]; initialRows: Row[]; readOnly: boolean
}) {
  const [rows, setRows] = useState<Row[]>(initialRows)
  const [customCols, setCustomCols] = useState<Col[]>([])
  const [order, setOrder] = useState<string[]>(cols.map(c => c.key))
  const [removed, setRemoved] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [hitIds, setHitIds] = useState<number[]>([])
  const [hitIdx, setHitIdx] = useState(0)
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const rowRefs = useRef<Record<number, HTMLTableRowElement | null>>({})
  const timers = useRef<Record<number, any>>({})

  useEffect(() => {
    (async () => {
      const [lRes, cRes] = await Promise.all([
        fetch(`/api/layout?sheet=${sheetKey}`).then(r => r.json()),
        fetch(`/api/custom-columns?sheet=${sheetKey}`).then(r => r.json()),
      ])
      const base = cols.map(c => c.key)
      const custom = (cRes.cols ?? []).map((c: any) => ({ key: c.key, label: c.label, type: c.type, options: c.options }))
      setCustomCols(custom)
      const allKeys = [...base, ...custom.map((c: Col) => c.key)]
      if (lRes.layout) {
        const saved = (lRes.layout.order as string[]).filter(k => allKeys.includes(k))
        const missing = allKeys.filter(k => !saved.includes(k))
        setOrder([...saved, ...missing])
        setRemoved(lRes.layout.removed as string[])
      } else setOrder(allKeys)
    })()
  }, [sheetKey])

  const allCols = useMemo(() => {
    const map = new Map<string, Col>()
    cols.forEach(c => map.set(c.key, c)); customCols.forEach(c => map.set(c.key, c))
    return map
  }, [cols, customCols])

  const visibleCols = useMemo(() =>
    order.map(k => allCols.get(k)).filter(Boolean).filter(c => !removed.includes(c!.key)) as Col[],
    [order, allCols, removed])

  async function saveLayout(nextOrder: string[], nextRemoved: string[], reason: string) {
    setOrder(nextOrder); setRemoved(nextRemoved)
    await fetch('/api/layout', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetKey, order: nextOrder, removed: nextRemoved, reason }) })
  }

  function moveCol(key: string, dir: -1 | 1) {
    const idx = order.indexOf(key); const j = idx + dir
    if (idx < 0 || j < 0 || j >= order.length) return
    const next = [...order]; [next[idx], next[j]] = [next[j], next[idx]]
    saveLayout(next, removed, 'move')
  }

  function removeCol(key: string) {
    if (!confirm('从你的模板中移除该列？可在“恢复历史”中还原。')) return
    saveLayout(order, [...removed, key], 'remove')
  }

  async function addCustomCol() {
    const label = prompt('新列名称'); if (!label) return
    const type = prompt('类型：text / number / date / status / select', 'text') || 'text'
    const res = await fetch('/api/custom-columns', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetKey, label, type }) })
    if (res.ok) location.reload()
  }

  async function openHistory() {
    const res = await fetch(`/api/layout/history?sheet=${sheetKey}`)
    setHistory((await res.json()).list ?? []); setShowHistory(true)
  }

  async function restore(hid: number) {
    await fetch('/api/layout/history', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetKey, historyId: hid }) })
    location.reload()
  }

  function cellValue(row: Row, c: Col) {
    return c.key.startsWith('custom_') ? row.customData?.[c.key] ?? '' : row[c.key]
  }

  function saveCell(row: Row, c: Col, value: any) {
    const next = c.key.startsWith('custom_')
      ? { ...row, customData: { ...(row.customData ?? {}), [c.key]: value } }
      : { ...row, [c.key]: value }
    setRows(rs => rs.map(r => r.id === row.id ? next : r))
    localStorage.setItem(`draft:${sheetKey}:${row.id}`, JSON.stringify(next))
    clearTimeout(timers.current[row.id])
    timers.current[row.id] = setTimeout(async () => {
      const url = sheetKey === 'customer' ? `/api/customers/${row.id}` : `/api/accounts/${sheetKey}/${row.id}`
      const res = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...next, version: row.version }) })
      if (res.status === 409) return alert('该记录已在别处修改')
      if (res.ok) {
        const { row: saved } = await res.json()
        setRows(rs => rs.map(r => r.id === saved.id ? saved : r))
        localStorage.removeItem(`draft:${sheetKey}:${row.id}`)
      }
    }, 800)
  }

  function flash(id: number) {
    const el = rowRefs.current[id]; if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2400)
  }

  function search(q: string) {
    setQuery(q); if (!q.trim()) return setHitIds([])
    const ids = rows.filter(r => visibleCols.some(c => String(cellValue(r, c) ?? '').includes(q))).map(r => r.id)
    setHitIds(ids); setHitIdx(0); if (ids[0]) flash(ids[0])
  }
  function nextHit() { if (!hitIds.length) return; const i = (hitIdx + 1) % hitIds.length; setHitIdx(i); flash(hitIds[i]) }

  async function deleteRow(id: number) {
    if (!confirm('删除后可在历史中恢复，确认删除？')) return
    const url = sheetKey === 'customer' ? `/api/customers/${id}` : `/api/accounts/${sheetKey}/${id}`
    await fetch(url, { method: 'DELETE' })
    setRows(rs => rs.filter(r => r.id !== id))
  }

  function onPaste(e: React.ClipboardEvent) {
    if (readOnly) return
    e.preventDefault()
    const grid = e.clipboardData.getData('text/plain').split('\n').map(l => l.split('\t'))
    const payload = grid.map(g => {
      const obj: any = { customData: {} }
      visibleCols.forEach((c, i) => {
        const v = g[i] ?? ''
        if (c.key.startsWith('custom_')) obj.customData[c.key] = v
        else obj[c.key] = v
      })
      return obj
    })
    fetch('/api/import', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheet: sheetKey, rows: payload }) }).then(r => r.json()).then(() => location.reload())
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2 items-center flex-wrap">
        <input value={query} onChange={e => search(e.target.value)} placeholder="查找…" className="border rounded px-2 py-1 text-sm" />
        <button onClick={nextHit} className="border rounded px-2 py-1 text-sm">下一个</button>
        <span className="text-xs text-gray-500">{hitIds.length ? `${hitIdx + 1}/${hitIds.length}` : '无命中'}</span>
        <button onClick={addCustomCol} className="border rounded px-2 py-1 text-sm ml-auto">+ 添加列</button>
        <button onClick={openHistory} className="border rounded px-2 py-1 text-sm">恢复历史</button>
      </div>

      <div className="overflow-auto max-h-[70vh] border rounded">
        <table className="min-w-full text-[clamp(12px,0.9vw,15px)]" onPaste={onPaste}>
          <thead className="sticky top-0 bg-gray-50 z-10">
            <tr>
              {!readOnly && <th className="p-2 border">删</th>}
              {visibleCols.map(c => (
                <th key={c.key} className="p-2 border whitespace-nowrap text-left">
                  <div className="flex items-center gap-1">
                    <span>{c.label}</span>
                    <button onClick={() => moveCol(c.key, -1)} className="text-xs text-gray-400">◀</button>
                    <button onClick={() => moveCol(c.key, 1)} className="text-xs text-gray-400">▶</button>
                    <button onClick={() => removeCol(c.key)} className="text-xs text-red-400">✕</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id} ref={el => { rowRefs.current[r.id] = el }}>
                {!readOnly && <td className="p-1 border text-center"><button onClick={() => deleteRow(r.id)} className="text-red-500">🗑️</button></td>}
                {visibleCols.map(c => {
                  const v = cellValue(r, c)
                  if (c.type === 'status') return (
                    <td key={c.key} className="p-1 border">
                      <StatusSelect value={v} disabled={readOnly} onChange={x => saveCell(r, c, x)} />
                    </td>
                  )
                  if (c.type === 'select') return (
                    <td key={c.key} className="p-1 border">
                      <select disabled={readOnly} value={v ?? ''} onChange={e => saveCell(r, c, e.target.value)} className="border rounded px-1">
                        <option value="">—</option>
                        {c.options?.map((o: string) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    </td>
                  )
                  return (
                    <td key={c.key} className="p-1 border">
                      <input disabled={readOnly} type={c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text'}
                        value={v ?? ''} onChange={e => saveCell(r, c, e.target.value)} className="w-full bg-transparent outline-none" />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showHistory && (
        <div className="border rounded p-3 bg-white">
          <div className="font-bold mb-2">列模板历史</div>
          <ul className="space-y-1 text-sm">
            {history.map(h => (
              <li key={h.id} className="flex justify-between">
                <span>{new Date(h.changedAt).toLocaleString()} · {h.reason}</span>
                <button onClick={() => restore(h.id)} className="text-blue-600">恢复</button>
              </li>
            ))}
          </ul>
          <button onClick={() => setShowHistory(false)} className="mt-2 text-gray-500">关闭</button>
        </div>
      )}
    </div>
  )
}