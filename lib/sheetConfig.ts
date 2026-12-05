export const statusOptions = ['✅', '❌', '🟢']
export const statusClass: Record<string, string> = {
  '✅': 'bg-green-100 text-green-800',
  '❌': 'bg-yellow-100 text-yellow-800',
  '🟢': 'bg-white text-blue-600 font-medium',
  '':  'bg-white text-gray-800',
}
export const androidOptions = ['是', '否']
export type ColType = 'text' | 'number' | 'date' | 'datetime' | 'status' | 'select'
export type Col = { key: string; label: string; type: ColType; options?: string[] }

export const customerCols: Col[] = [
  { key: 'loanDate', label: '下款日期', type: 'date' },
  { key: 'endDate', label: '结束日期', type: 'date' },
  { key: 'name', label: '名字', type: 'text' },
  { key: 'quota', label: '额度', type: 'number' },
  { key: 'principal', label: '本金', type: 'number' },
  { key: 'weeklyRenew', label: '周续', type: 'number' },
  { key: 'dailyRenew', label: '天续', type: 'number' },
  { key: 'profit', label: '利润', type: 'number' },
  { key: 'overdue', label: '逾期', type: 'number' },
  { key: 'receivedAt', label: '收款时间', type: 'datetime' },
  { key: 'status', label: '状态', type: 'status' },
  { key: 'remark', label: '备注', type: 'text' },
  { key: 'phoneModel', label: '手机型号', type: 'text' },
  { key: 'phoneCondition', label: '手机情况', type: 'text' },
  { key: 'idCard', label: '身份证号码', type: 'text' },
  { key: 'location', label: '当前所在地', type: 'text' },
  { key: 'imei', label: 'IMEI', type: 'text' },
  { key: 'agent', label: '中介', type: 'text' },
  { key: 'commission', label: '佣金', type: 'number' },
  { key: 'supervision', label: '监管期数', type: 'number' },
  { key: 'isAndroid', label: '是否安卓', type: 'select', options: androidOptions },
]

export const appleCols: Col[] = [
  { key: 'account', label: '账号', type: 'text' },
  { key: 'oldPwd', label: 'ID原密码', type: 'text' },
  { key: 'newPwd', label: 'ID更改后密码', type: 'text' },
  { key: 'date', label: '日期', type: 'date' },
  { key: 'user', label: '使用人', type: 'text' },
  { key: 'imei', label: 'IMEI', type: 'text' },
  { key: 'friend', label: '朋友', type: 'text' },
  { key: 'work', label: '工作', type: 'text' },
  { key: 'parents', label: '父母', type: 'text' },
  { key: 'birthDate', label: '出生日期', type: 'date' },
  { key: 'status', label: '状态', type: 'status' },
]

export const huaweiCols: Col[] = [
  { key: 'account', label: '账号', type: 'text' },
  { key: 'oldPwd', label: 'ID原密码', type: 'text' },
  { key: 'newPwd', label: 'ID更改后密码', type: 'text' },
  { key: 'user', label: '使用人', type: 'text' },
  { key: 'model', label: '型号', type: 'text' },
  { key: 'imei', label: 'IMEI', type: 'text' },
  { key: 'status', label: '状态', type: 'status' },
]
export const honorCols = huaweiCols

export const xiaomiCols: Col[] = [
  { key: 'phone', label: '号码', type: 'text' },
  { key: 'account', label: '账号', type: 'text' },
  { key: 'oldPwd', label: 'ID原密码', type: 'text' },
  { key: 'newPwd', label: 'ID更改后密码', type: 'text' },
  { key: 'user', label: '使用人', type: 'text' },
  { key: 'model', label: '型号', type: 'text' },
  { key: 'imei', label: 'IMEI', type: 'text' },
  { key: 'hospital', label: '医院', type: 'text' },
  { key: 'headTeacher', label: '班主任', type: 'text' },
  { key: 'grandpa', label: '外公', type: 'text' },
  { key: 'grandma', label: '外婆', type: 'text' },
  { key: 'status', label: '状态', type: 'status' },
]

export const sheetMap = {
  customer: { model: 'customer', cols: customerCols, title: '客户' },
  apple:    { model: 'appleAccount', cols: appleCols, title: '苹果' },
  huawei:   { model: 'huaweiAccount', cols: huaweiCols, title: '华为' },
  honor:    { model: 'honorAccount', cols: honorCols, title: '荣耀' },
  xiaomi:   { model: 'xiaomiAccount', cols: xiaomiCols, title: '小米' },
} as const
export type SheetKey = keyof typeof sheetMap