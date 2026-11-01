import { NextRequest, NextResponse } from 'next/server'
import { guard } from '@/lib/guard'
import { exportAccount } from '@/lib/account'
export async function GET(req: NextRequest) {
  const { p, user, res } = await guard(req, 'export', true); if (res) return res
  const data = await exportAccount((p.db as any).pool, Number(user.id))
  if (!data) return new NextResponse('Not found', { status: 404 })
  return new NextResponse(JSON.stringify(data, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8',
    'content-disposition': `attachment; filename="thebigideas-my-data-${new Date().toISOString().slice(0, 10)}.json"`, 'cache-control': 'no-store' } })
}
