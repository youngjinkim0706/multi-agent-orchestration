'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/users/queries'
import type { FormState } from '@/lib/forms'
import { prisma } from '@/lib/prisma'
import { createCommentSchema } from './validation'

export async function createComment(
  taskId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const parsed = createCommentSchema.safeParse({
    content: formData.get('content'),
  })
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors }
  }

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true },
  })
  if (!task) return { error: '작업을 찾을 수 없습니다.' }

  await prisma.comment.create({
    data: {
      taskId,
      authorId: user.id,
      content: parsed.data.content,
    },
  })

  revalidatePath(`/tasks/${taskId}`)
  revalidatePath('/tasks')

  return { success: '코멘트가 등록되었습니다.' }
}
