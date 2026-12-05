import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { todayRange } from '@/lib/time'

export async function GET() {
  const user = await getSession()
  if (!user) return Response.json({ error: '未登录' }, { status: 401 })
  const { start, end } = todayRange()
  const owner = user.role === 'user' ? { ownerId: user.id } : {}
  const base = { deletedAt: null, ...owner }

  const [pay, full, renew, overdue, todo] = await Promise.all([
    prisma.customer.aggregate({ where: { ...base, receivedAt: { gte: start, lt: end } }, _count: true, _sum: { profit: true } }),
    prisma.customer.aggregate({ where: { ...base, receivedAt: { gte: start, lt: end }, remark: { contains: '全款' } }, _sum: { principal: true } }),
    prisma.customer.aggregate({ where: { ...base, loanDate: { gte: start, lt: end }, remark: { contains: '复租' } }, _count: true, _sum: { principal: true } }),
    prisma.customer.aggregate({ where: { ...base, endDate: { lt: start }, receivedAt: null, overdue: { gt: 0 } }, _count: true, _sum: { overdue: true } }),
    prisma.customer.count({ where: { ...base, endDate: { lte: end }, receivedAt: null } }),
  ])

  return Response.json({
    todo, payCount: pay._count, payProfit: pay._sum.profit ?? 0, payFull: full._sum.principal ?? 0,
    renewCount: renew._count, renewAmount: renew._sum.principal ?? 0,
    overdueCount: overdue._count, overdueAmount: overdue._sum.overdue ?? 0,
  })
}