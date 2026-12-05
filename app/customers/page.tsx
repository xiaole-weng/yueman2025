import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { EditableTable } from '@/components/EditableTable'
import { customerCols } from '@/lib/sheetConfig'

export default async function CustomersPage() {
  const user = await getSession()
  if (!user) redirect('/login')
  const where: any = { deletedAt: null }
  if (user.role === 'user') where.ownerId = user.id
  const rows = await prisma.customer.findMany({ where, orderBy: { id: 'desc' }, take: 2000 })
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">客户</h1>
        <div className="flex gap-2">
          <a href="/api/export?sheet=customer" className="border rounded px-3 py-1.5 text-sm">导出客户</a>
          <a href="/api/export?sheet=all" className="border rounded px-3 py-1.5 text-sm">导出全部</a>
        </div>
      </div>
      <EditableTable sheetKey="customer" cols={customerCols} initialRows={rows as any} readOnly={user.role === 'admin'} />
    </div>
  )
}