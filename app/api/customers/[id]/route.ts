import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser, canEdit, canDelete } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser()
  const id = Number(params.id)
  const old = await prisma.customer.findUnique({ where: { id } })
  if (!old || old.deletedAt) return Response.json({ error: '不存在' }, { status: 404 })
  if (!canEdit(user, old.ownerId)) return Response.json({ error: '无权限' }, { status: 403 })
  const { version, ...data } = await req.json()
  if (version !== old.version) return Response.json({ error: '冲突' }, { status: 409 })
  await prisma.recordHistory.create({ data: { tableName: 'Customer', recordId: id, snapshot: old as any, changedBy: user.id, reason: 'edit' } })
  const row = await prisma.customer.update({ where: { id }, data: { ...data, version: old.version + 1 } })
  return Response.json({ row })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser()
  const id = Number(params.id)
  const old = await prisma.customer.findUnique({ where: { id } })
  if (!old || old.deletedAt) return Response.json({ error: '不存在' }, { status: 404 })
  if (!canDelete(user, old.ownerId)) return Response.json({ error: '无权限' }, { status: 403 })
  await prisma.recordHistory.create({ data: { tableName: 'Customer', recordId: id, snapshot: old as any, changedBy: user.id, reason: 'delete' } })
  await prisma.customer.update({ where: { id }, data: { deletedAt: new Date(), deletedBy: user.id } })
  return Response.json({ ok: true })
}