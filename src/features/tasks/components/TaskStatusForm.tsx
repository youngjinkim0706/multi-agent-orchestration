'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/Button'
import type { FormState } from '@/lib/forms'

export function TaskStatusForm({
  action,
  defaultStatus,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>
  defaultStatus: 'PENDING' | 'IN_PROGRESS' | 'DONE'
}) {
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <form action={formAction} className="flex items-center gap-3">
      <select
        name="status"
        defaultValue={defaultStatus}
        className="rounded-md border border-gray-300 px-3 py-2 text-sm"
      >
        <option value="PENDING">대기</option>
        <option value="IN_PROGRESS">진행</option>
        <option value="DONE">완료</option>
      </select>
      <Button disabled={pending}>{pending ? '변경 중...' : '상태 변경'}</Button>
      {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state?.success ? <p className="text-sm text-green-700">{state.success}</p> : null}
    </form>
  )
}
