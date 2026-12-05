import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const id = Number(params.id)
  const item = await prisma.navItem.findUnique({ where: { id } })
  if (!item) return Response.json({ error: '不存在' }, { status: 404 })
  if (user.role !== 'super_admin' && item.ownerId !== user.id) return Response.json({ error: '无权限' }, { status: 403 })
  return Response.json({ item: await prisma.navItem.update({ where: { id }, data: await req.json() }) })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const id = Number(params.id)
  const item = await prisma.navItem.findUnique({ where: { id } })
  if (!item) return Response.json({ error: '不存在' }, { status: 404 })
  if (item.isSystem) return Response.json({ error: '系统导航不可删' }, { status: 403 })
  if (user.role !== 'super_admin' && item.ownerId !== user.id) return Response.json({ error: '无权限' }, { status: 403 })
  await prisma.navItem.delete({ where: { id } })
  return Response.json({ ok: true })
}