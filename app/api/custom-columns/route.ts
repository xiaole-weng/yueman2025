import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const user = await requireUser()
  const sheetKey = req.nextUrl.searchParams.get('sheet') || ''
  const cols = await prisma.customColumn.findMany({
    where: { sheetKey, deletedAt: null, OR: [{ ownerId: user.id }, { ownerId: null }] },
    orderBy: { sortOrder: 'asc' },
  })
  return Response.json({ cols })
}

export async function POST(req: NextRequest) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const { sheetKey, label, type = 'text', options = null } = await req.json()
  if (!sheetKey || !label) return Response.json({ error: '参数缺失' }, { status: 400 })
  const key = `custom_${Date.now()}`
  const max = await prisma.customColumn.aggregate({ where: { sheetKey }, _max: { sortOrder: true } })
  const col = await prisma.customColumn.create({ data: { ownerId: user.id, sheetKey, key, label, type, options, sortOrder: (max._max.sortOrder ?? 0) + 1 } })
  return Response.json({ col })
}