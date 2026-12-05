import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
const prisma = new PrismaClient()

async function main() {
  await prisma.appSetting.upsert({
    where: { key: 'registration_open' },
    update: {},
    create: { key: 'registration_open', value: 'true' },
  })

  const exists = await prisma.user.findFirst({ where: { role: 'super_admin' } })
  if (!exists) {
    await prisma.user.create({
      data: { username: '000', passwordHash: await bcrypt.hash('000', 10), role: 'super_admin' },
    })
    console.log('超级管理员：000 / 000')
  }

  const navs = [
    { label: '工作台', path: '/', sortOrder: 0, isSystem: true },
    { label: '客户', path: '/customers', sortOrder: 1, isSystem: true },
    { label: '苹果', path: '/brand/apple', sortOrder: 2, isSystem: true },
    { label: '华为', path: '/brand/huawei', sortOrder: 3, isSystem: true },
    { label: '荣耀', path: '/brand/honor', sortOrder: 4, isSystem: true },
    { label: '小米', path: '/brand/xiaomi', sortOrder: 5, isSystem: true },
  ]
  for (const n of navs) {
    const e = await prisma.navItem.findFirst({ where: { path: n.path } })
    if (!e) await prisma.navItem.create({ data: n })
  }
}
main().finally(() => prisma.$disconnect())