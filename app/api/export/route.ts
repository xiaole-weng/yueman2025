import { NextRequest } from 'next/server'
import * as XLSX from 'xlsx'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { sheetMap, SheetKey } from '@/lib/sheetConfig'

function fmt(v: any, dt = false) {
  if (!v) return ''
  const d = new Date(v)
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0')
  if (!dt) return `${y}-${m}-${day}`
  return `${y}-${m}-${day} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export async function GET(req: NextRequest) {
  const user = await requireUser()
  const sp = req.nextUrl.searchParams.get('sheet') as SheetKey | 'all'
  const includeDeleted = req.nextUrl.searchParams.get('includeDeleted') === 'true' && user.role === 'super_admin'
  const keys: SheetKey[] = sp === 'all' ? ['customer','apple','huawei','honor','xiaomi'] : [sp]
  const wb = XLSX.utils.book_new()

  for (const key of keys) {
    const cfg = sheetMap[key]
    const model = (prisma as any)[cfg.model]
    const where: any = includeDeleted ? {} : { deletedAt: null }
    if (user.role === 'user') where.ownerId = user.id
    const rows = await model.findMany({ where, orderBy: { id: 'asc' } })
    const customCols = await prisma.customColumn.findMany({ where: { sheetKey: key, deletedAt: null }, orderBy: { sortOrder: 'asc' } })
    const headers = [...cfg.cols.map(c => c.label), ...customCols.map(c => c.label)]
    const aoa: any[][] = [headers]
    for (const r of rows) {
      const line: any[] = cfg.cols.map(c => {
        const v = r[c.key]
        if (c.type === 'date' || c.type === 'datetime') return fmt(v, c.type === 'datetime')
        if (c.type === 'number') return v == null ? '' : Number(v)
        return v ?? ''
      })
      for (const cc of customCols) line.push(r.customData?.[cc.key] ?? '')
      aoa.push(line)
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), cfg.title)
  }

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  return new Response(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="yueman2025_${Date.now()}.xlsx"`,
    },
  })
}