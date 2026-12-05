import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { todayRange } from '@/lib/time'

export default async function Home() {
  const user = await getSession()
  if (!user) redirect('/login')
  const { start, end } = todayRange()
  const owner = user.role === 'user' ? { ownerId: user.id } : {}
  const base = { ...owner, deletedAt: null }

  const [pay, full, renew, overdue, todo] = await Promise.all([
    prisma.customer.aggregate({ where: { ...base, receivedAt: { gte: start, lt: end } }, _count: true, _sum: { profit: true } }),
    prisma.customer.aggregate({ where: { ...base, receivedAt: { gte: start, lt: end }, remark: { contains: '全款' } }, _sum: { principal: true } }),
    prisma.customer.aggregate({ where: { ...base, loanDate: { gte: start, lt: end }, remark: { contains: '复租' } }, _count: true, _sum: { principal: true } }),
    prisma.customer.aggregate({ where: { ...base, endDate: { lt: start }, receivedAt: null, overdue: { gt: 0 } }, _count: true, _sum: { overdue: true } }),
    prisma.customer.count({ where: { ...base, endDate: { lte: end }, receivedAt: null } }),
  ])

  const navs = await prisma.navItem.findMany({
    where: user.role === 'user' ? { OR: [{ ownerId: null }, { ownerId: user.id }] } : {},
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-blue-900 text-white p-4 space-y-2">
        <div className="font-bold mb-4">yueman2025</div>
        {navs.map(n => <Link key={n.id} href={n.path} className="block px-2 py-1 rounded hover:bg-blue-800">{n.label}</Link>)}
        <Link href="/admin" className="block px-2 py-1 rounded hover:bg-blue-800">管理</Link>
      </aside>
      <main className="flex-1 p-6 space-y-4">
        <h1 className="text-2xl font-bold">个人办公工作台</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card title="待办" value={todo} />
          <Card title="今日收款笔数" value={pay._count} />
          <Card title="今日收款利润" value={Number(pay._sum.profit ?? 0)} />
          <Card title="今日全款" value={Number(full._sum.principal ?? 0)} />
          <Card title="今日复租笔数" value={renew._count} />
          <Card title="今日复租金额" value={Number(renew._sum.principal ?? 0)} />
          <Card title="今日逾期笔数" value={overdue._count} />
          <Card title="今日逾期金额" value={Number(overdue._sum.overdue ?? 0)} />
        </div>
      </main>
    </div>
  )
}

function Card({ title, value }: { title: string; value: any }) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <div className="text-sm text-gray-500">{title}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  )
}