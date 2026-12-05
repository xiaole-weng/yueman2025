import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { EditableTable } from '@/components/EditableTable'
import { appleCols, huaweiCols, honorCols, xiaomiCols, SheetKey } from '@/lib/sheetConfig'

const brandConfig: Record<string, { model: string; cols: any[]; title: string }> = {
  apple:  { model: 'appleAccount',  cols: appleCols,  title: '苹果' },
  huawei: { model: 'huaweiAccount', cols: huaweiCols, title: '华为' },
  honor:  { model: 'honorAccount',  cols: honorCols,  title: '荣耀' },
  xiaomi: { model: 'xiaomiAccount', cols: xiaomiCols, title: '小米' },
}

export default async function BrandPage({ params }: { params: { brand: string } }) {
  const user = await getSession()
  if (!user) redirect('/login')
  const cfg = brandConfig[params.brand]
  if (!cfg) redirect('/')
  const where: any = { deletedAt: null }
  if (user.role === 'user') where.ownerId = user.id
  const rows = await (prisma as any)[cfg.model].findMany({ where, orderBy: { id: 'desc' }, take: 2000 })
  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{cfg.title}</h1>
        <a href={`/api/export?sheet=${params.brand}`} className="border rounded px-3 py-1.5 text-sm">导出{cfg.title}</a>
      </div>
      <EditableTable sheetKey={params.brand as SheetKey} cols={cfg.cols} initialRows={rows as any} readOnly={user.role === 'admin'} />
    </div>
  )
}