import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser } from '@/lib/auth'

const modelMap: Record<string, string> = { apple: 'appleAccount', huawei: 'huaweiAccount', honor: 'honorAccount', xiaomi: 'xiaomiAccount' }

export async function GET(req: NextRequest, { params }: { params: { brand: string } }) {
  const user = await requireUser()
  const model = modelMap[params.brand]
  if (!model) return Response.json({ error: '非法品牌' }, { status: 400 })
  const where: any = { deletedAt: null }
  if (user.role === 'user') where.ownerId = user.id
  return Response.json({ rows: await (prisma as any)[model].findMany({ where, orderBy: { id: 'desc' }, take: 2000 }) })
}

export async function POST(req: NextRequest, { params }: { params: { brand: string } }) {
  const user = await requireUser()
  if (user.role === 'admin') return Response.json({ error: '只读' }, { status: 403 })
  const model = modelMap[params.brand]
  if (!model) return Response.json({ error: '非法品牌' }, { status: 400 })
  const body = await req.json()
  const row = await (prisma as any)[model].create({ data: { ...body, ownerId: user.role === 'user' ? user.id : body.ownerId ?? user.id } })
  return Response.json({ row })
}