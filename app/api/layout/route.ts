import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const user = await requireUser()
  const sheetKey = req.nextUrl.searchParams.get('sheet') || ''
  const layout = await prisma.userSheetLayout.findUnique({ where: { userId_sheetKey: { userId: user.id, sheetKey } } })
  return Response.json({ layout })
}

export async function PATCH(req: NextRequest) {
  const user = await requireUser()
  const { sheetKey, order, removed, reason = 'move' } = await req.json()
  const current = await prisma.userSheetLayout.findUnique({ where: { userId_sheetKey: { userId: user.id, sheetKey } } })
  if (current) {
    await prisma.layoutHistory.create({ data: { userId: user.id, sheetKey, order: current.order as any, removed: current.removed as any, reason } })
  }
  const layout = await prisma.userSheetLayout.upsert({
    where: { userId_sheetKey: { userId: user.id, sheetKey } },
    update: { order, removed }, create: { userId: user.id, sheetKey, order, removed },
  })
  return Response.json({ layout })
}