import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { requireUser, canEdit, canDelete } from '@/lib/auth'

const modelMap: Record<string, string> = { apple: 'appleAccount', huawei: 'huaweiAccount', honor: 'honorAccount', xiaomi: 'xiaomiAccount' }
const tableMap: Record<string, string> = { apple: 'AppleAccount', huawei: 'HuaweiAccount', honor: 'HonorAccount', xiaomi: 'XiaomiAccount' }

export async function PATCH(req: NextRequest, { params }: { params: { brand: string; id: string } }) {
  const user = await requireUser()
  const model = modelMap[params.brand]
  if (!model) return Response.json({ error: '非法品牌' }, { status: 400 })
  const id = Number(params.id)
  const old = await (prisma as any)[model].findUnique({ where: { id } })
  if (!old || old.deletedAt) return Response.json({ error: '不存在' }, { status: 404 })
  if (!canEdit(user, old.ownerId)) return Response.json({ error: '无权限' }, { status: 403 })
  const { version, ...data } = await req.json()
  if (version !== old.version) return Response.json({ error: '冲突' }, { status: 409 })
  await prisma.recordHistory.create({ data: { tableName: tableMap[params.brand], recordId: id, snapshot: old, changedBy: user.id, reason: 'edit' } })
  const row = await (prisma as any)[model].update({ where: { id }, data: { ...data, version: old.version + 1 } })
  return Response.json({ row })
}

export async function DELETE(req: NextRequest, { params }: { params: { brand: string; id: string } }) {
  const user = await requireUser()
  const model = modelMap[params.brand]
  if (!model) return Response.json({ error: '非法品牌' }, { status: 400 })
  const id = Number(params.id)
  const old = await (prisma as any)[model].findUnique({ where: { id } })
  if (!old || old.deletedAt) return Response.json({ error: '不存在' }, { status: 404 })
  if (!canDelete(user, old.ownerId)) return Response.json({ error: '无权限' }, { status: 403 })
  await prisma.recordHistory.create({ data: { tableName: tableMap[params.brand], recordId: id, snapshot: old, changedBy: user.id, reason: 'delete' } })
  await (prisma as any)[model].update({ where: { id }, data: { deletedAt: new Date(), deletedBy: user.id } })
  return Response.json({ ok: true })
}