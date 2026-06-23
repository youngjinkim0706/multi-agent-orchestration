import { z } from 'zod'

export const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, '코멘트를 입력하세요')
    .max(2000, '코멘트는 2000자 이하여야 합니다'),
})

export const taskSearchSchema = z.object({
  q: z.string().trim().default(''),
})

export const taskTitle = z.string().trim().min(1, '제목을 입력하세요').max(100, '제목은 100자 이하여야 합니다')
export const taskDescription = z.string().trim().max(2000, '설명은 2000자 이하여야 합니다').optional()

export const createTaskSchema = z.object({
  title: taskTitle,
  description: taskDescription,
  assigneeId: z.string().min(1).nullable().optional(),
})

export const updateTaskSchema = z.object({
  title: taskTitle,
  description: taskDescription,
  assigneeId: z.string().min(1).nullable().optional(),
})

export const changeTaskStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE']),
})
