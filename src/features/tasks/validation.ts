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

export const changeTaskStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE']),
})
