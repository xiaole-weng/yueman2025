import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const user = await requireUser()
  const { tableName, recordId, targetTime } = await req.json()
  const allowed = ['Customer', 'AppleAccount', 'HuaweiAccount', 'HonorAccount', 'XiaomiAccount']
  if (!allowed.includes(tableName)) return Response.json({ error: '非法表' }, { status: 400 })
  const hist = await prisma.recordHistory.findFirst({ where: { tableName, recordId, changedAt: { lte: new Date(targetTime) } }, orderBy: { changedAt: 'desc' } })
  if (!hist) return Response.json({ error: '无历史快照' }, { status: 404 })
  const model = (prisma as any)[tableName.charAt(0).toLowerCase() + tableName.slice(1)]
  const current = await model.findUnique({ where: { id: recordId } })
  if (!current) return Response.json({ error: '记录不存在' }, { status: 404 })
  if (user.role !== 'super_admin' && current.ownerId !== user.id) return Response.json({ error: '无权限' }, { status: 403 })
  await prisma.recordHistory.create({ data: { tableName, recordId, snapshot: current, changedBy: user.id, reason: 'restore' } })
  const snap: any = hist.snapshot
  delete snap.id; snap.deletedAt = null; snap.deletedBy = null
  const row = await model.update({ where: { id: recordId }, data: snap })
  return Response.json({ row })
}