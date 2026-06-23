'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui/Button'
import { FieldError } from '@/components/ui/FieldError'
import type { FormState } from '@/lib/forms'

export function CommentForm({
  action,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>
}) {
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <form action={formAction} className="space-y-3">
      <textarea
        name="content"
        placeholder="코멘트를 입력하세요"
        className="min-h-24 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
      />
      <FieldError messages={state?.fieldErrors?.content} />
      {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state?.success ? <p className="text-sm text-green-700">{state.success}</p> : null}
      <Button disabled={pending}>{pending ? '등록 중...' : '코멘트 등록'}</Button>
    </form>
  )
}
