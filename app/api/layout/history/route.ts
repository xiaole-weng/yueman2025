import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const user = await requireUser()
  const sheetKey = req.nextUrl.searchParams.get('sheet') || ''
  const list = await prisma.layoutHistory.findMany({ where: { userId: user.id, sheetKey }, orderBy: { changedAt: 'desc' }, take: 50 })
  return Response.json({ list })
}

export async function POST(req: NextRequest) {
  const user = await requireUser()
  const { sheetKey, historyId } = await req.json()
  const h = await prisma.layoutHistory.findUnique({ where: { id: historyId } })
  if (!h || h.userId !== user.id || h.sheetKey !== sheetKey) return Response.json({ error: '无权限' }, { status: 403 })
  const current = await prisma.userSheetLayout.findUnique({ where: { userId_sheetKey: { userId: user.id, sheetKey } } })
  if (current) {
    await prisma.layoutHistory.create({ data: { userId: user.id, sheetKey, order: current.order as any, removed: current.removed as any, reason: 'restore' } })
  }
  const layout = await prisma.userSheetLayout.upsert({
    where: { userId_sheetKey: { userId: user.id, sheetKey } },
    update: { order: h.order as any, removed: h.removed as any },
    create: { userId: user.id, sheetKey, order: h.order as any, removed: h.removed as any },
  })
  return Response.json({ layout })
}