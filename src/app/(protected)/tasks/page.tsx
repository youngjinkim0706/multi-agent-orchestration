import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { TaskSearchForm } from '@/features/tasks/components/TaskSearchForm'
import { listTasks } from '@/features/tasks/queries'
import { taskSearchSchema } from '@/features/tasks/validation'

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const raw = await searchParams
  const parsed = taskSearchSchema.parse({ q: raw.q ?? '' })
  const tasks = await listTasks(parsed.q)

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold">작업</h1>
        <Link href="/tasks/new">
          <Button>새 작업</Button>
        </Link>
      </div>

      <TaskSearchForm defaultQuery={parsed.q} />

      <ul className="space-y-3">
        {tasks.map((task) => (
          <li key={task.id} className="rounded-md border p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Link href={`/tasks/${task.id}`} className="text-base font-medium hover:underline">
                  {task.title}
                </Link>
                {task.description ? <p className="text-sm text-gray-700">{task.description}</p> : null}
                <div className="text-xs text-gray-500">
                  등록자: {task.author.name ?? task.author.email}
                  {task.assignee ? ` · 담당자: ${task.assignee.name ?? task.assignee.email}` : ''}
                </div>
              </div>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                {task.status}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
