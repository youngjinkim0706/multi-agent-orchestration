import Link from 'next/link'
import { getCurrentUser } from '@/features/users/queries'

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) return null
  return (
    <main className="mx-auto max-w-md space-y-4 p-8">
      <h1 className="text-xl font-bold">대시보드</h1>
      <p>
        안녕하세요, <strong>{user.name ?? user.email}</strong> 님!
      </p>
      <ul className="text-sm text-gray-600">
        <li>이메일: {user.email}</li>
        <li>가입일: {user.createdAt.toLocaleDateString('ko-KR')}</li>
      </ul>
      <p className="text-sm">
        <Link href="/tasks" className="font-medium text-blue-600 hover:underline">
          작업 보러 가기
        </Link>
      </p>
    </main>
  )
}
