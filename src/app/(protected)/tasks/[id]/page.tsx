import { notFound } from 'next/navigation'
import { createComment } from '@/features/tasks/actions'
import { changeTaskStatus } from '@/features/tasks/actions'
import { CommentForm } from '@/features/tasks/components/CommentForm'
import { CommentList } from '@/features/tasks/components/CommentList'
import { TaskStatusForm } from '@/features/tasks/components/TaskStatusForm'
import { getCurrentUser } from '@/features/users/queries'
import { canChangeTaskStatus } from '@/features/tasks/permissions'
import { getTaskById } from '@/features/tasks/queries'

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [task, user] = await Promise.all([getTaskById(id), getCurrentUser()])

  if (!task) notFound()

  const canChange = user ? canChangeTaskStatus(task, user.id) : false

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <section className="space-y-3 rounded-md border p-5">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-xl font-bold">{task.title}</h1>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
            {task.status}
          </span>
        </div>
        {task.description ? <p className="whitespace-pre-wrap text-sm text-gray-700">{task.description}</p> : null}
        <dl className="grid gap-2 text-sm text-gray-600">
          <div>
            <dt className="font-medium text-gray-900">등록자</dt>
            <dd>{task.author.name ?? task.author.email}</dd>
          </div>
          <div>
            <dt className="font-medium text-gray-900">담당자</dt>
            <dd>{task.assignee ? task.assignee.name ?? task.assignee.email : '미지정'}</dd>
          </div>
        </dl>
        {canChange ? (
          <TaskStatusForm action={changeTaskStatus.bind(null, task.id)} defaultStatus={task.status} />
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">코멘트</h2>
        <CommentForm action={createComment.bind(null, task.id)} />
        <CommentList comments={task.comments} />
      </section>
    </main>
  )
}
