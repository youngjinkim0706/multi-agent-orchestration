'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/Button'
import { FieldError } from '@/components/ui/FieldError'
import { Input } from '@/components/ui/Input'
import type { FormState } from '@/lib/forms'

export function TaskForm({
  action,
  users,
  defaultValues,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>
  users: Array<{ id: string; email: string; name: string | null }>
  defaultValues?: { title?: string; description?: string; assigneeId?: string | null }
}) {
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Input name="title" placeholder="제목" defaultValue={defaultValues?.title ?? ''} />
        <FieldError messages={state?.fieldErrors?.title} />
      </div>
      <div>
        <textarea
          name="description"
          placeholder="설명"
          defaultValue={defaultValues?.description ?? ''}
          className="min-h-32 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        <FieldError messages={state?.fieldErrors?.description} />
      </div>
      <div>
        <select
          name="assigneeId"
          defaultValue={defaultValues?.assigneeId ?? ''}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">담당자 미지정</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name ?? user.email}
            </option>
          ))}
        </select>
        <FieldError messages={state?.fieldErrors?.assigneeId} />
      </div>
      {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button disabled={pending}>{pending ? '저장 중...' : '저장'}</Button>
    </form>
  )
}
