import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function GET() {
  const user = await requireUser()
  const where: any = { deletedAt: null }
  if (user.role === 'user') where.ownerId = user.id
  return Response.json({ rows: await prisma.customer.findMany({ where, orderBy: { id: 'desc' }, take: 2000 }) })
}

export async function POST(req: NextRequest) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const body = await req.json()
  const row = await prisma.customer.create({ data: { ...body, ownerId: user.role === 'user' ? user.id : body.ownerId ?? user.id } })
  return Response.json({ row })
}