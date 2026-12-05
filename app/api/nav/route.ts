import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function GET() {
  const user = await requireUser()
  const where: any = { visible: true }
  if (user.role === 'user') where.OR = [{ ownerId: null }, { ownerId: user.id }]
  return Response.json({ items: await prisma.navItem.findMany({ where, orderBy: { sortOrder: 'asc' } }) })
}

export async function POST(req: NextRequest) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const { label, path, icon } = await req.json()
  const item = await prisma.navItem.create({ data: { label, path, icon, ownerId: user.role === 'user' ? user.id : null } })
  return Response.json({ item })
}