import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser()
  const id = Number(params.id)
  const col = await prisma.customColumn.findUnique({ where: { id } })
  if (!col) return Response.json({ error: '不存在' }, { status: 404 })
  if (user.role !== 'super_admin' && col.ownerId !== user.id) return Response.json({ error: '无权限' }, { status: 403 })
  await prisma.customColumn.update({ where: { id }, data: { deletedAt: new Date() } })
  return Response.json({ ok: true })
}