import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { sheetMap, SheetKey } from '@/lib/sheetConfig'

export async function POST(req: NextRequest) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const { sheet, rows } = await req.json() as { sheet: SheetKey; rows: any[] }
  const cfg = sheetMap[sheet]
  if (!cfg) return Response.json({ error: '非法 sheet' }, { status: 400 })
  const model = (prisma as any)[cfg.model]
  const data = rows.map(r => ({ ...r, ownerId: user.role === 'user' ? user.id : r.ownerId ?? user.id }))
  const result = await model.createMany({ data })
  return Response.json({ inserted: result.count })
}