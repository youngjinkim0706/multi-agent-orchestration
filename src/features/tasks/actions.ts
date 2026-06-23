'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/users/queries'
import type { FormState } from '@/lib/forms'
import { prisma } from '@/lib/prisma'
import {
  createCommentSchema,
  createTaskSchema,
  updateTaskSchema,
  changeTaskStatusSchema,
} from './validation'
import { canEditTask, canChangeTaskStatus } from './permissions'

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

export async function createTask(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const parsed = createTaskSchema.safeParse({
    title: formData.get('title'),
    description: (formData.get('description') as string) || undefined,
    assigneeId: (formData.get('assigneeId') as string) || null,
  })
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors }

  const task = await prisma.task.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      authorId: user.id,
      assigneeId: parsed.data.assigneeId ?? null,
    },
  })

  revalidatePath('/tasks')
  redirect(`/tasks/${task.id}`)
}

export async function updateTask(
  taskId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const parsed = updateTaskSchema.safeParse({
    title: formData.get('title'),
    description: (formData.get('description') as string) || undefined,
    assigneeId: (formData.get('assigneeId') as string) || null,
  })
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors }

  const task = await prisma.task.findUnique({ where: { id: taskId } })
  if (!task) return { error: '작업을 찾을 수 없습니다.' }
  if (!canEditTask(task, user.id)) return { error: '등록자만 작업을 수정할 수 있습니다.' }

  await prisma.task.update({
    where: { id: taskId },
    data: {
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      assigneeId: parsed.data.assigneeId ?? null,
    },
  })

  revalidatePath('/tasks')
  revalidatePath(`/tasks/${taskId}`)
  return { success: '작업이 저장되었습니다.' }
}

export async function changeTaskStatus(
  taskId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const parsed = changeTaskStatusSchema.safeParse({ status: formData.get('status') })
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors }

  const task = await prisma.task.findUnique({ where: { id: taskId } })
  if (!task) return { error: '작업을 찾을 수 없습니다.' }
  if (!canChangeTaskStatus(task, user.id)) return { error: '상태를 변경할 권한이 없습니다.' }

  await prisma.task.update({
    where: { id: taskId },
    data: { status: parsed.data.status },
  })

  revalidatePath('/tasks')
  revalidatePath(`/tasks/${taskId}`)
  return { success: '상태가 변경되었습니다.' }
}
