import { createTask } from '@/features/tasks/actions'
import { TaskForm } from '@/features/tasks/components/TaskForm'
import { listUsers } from '@/features/users/queries'

export default async function NewTaskPage() {
  const users = await listUsers()

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-xl font-bold">새 작업</h1>
      <TaskForm action={createTask} users={users} />
    </main>
  )
}
