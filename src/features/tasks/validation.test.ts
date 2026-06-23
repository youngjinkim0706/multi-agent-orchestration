import { describe, expect, it } from 'vitest'
import { createCommentSchema, createTaskSchema, updateTaskSchema, changeTaskStatusSchema } from './validation'

describe('createCommentSchema', () => {
  it('본문이 있으면 통과시킨다', () => {
    const r = createCommentSchema.safeParse({ content: '첫 코멘트' })
    expect(r.success).toBe(true)
  })

  it('빈 본문을 거른다', () => {
    const r = createCommentSchema.safeParse({ content: '' })
    expect(r.success).toBe(false)
  })
})

describe('createTaskSchema', () => {
  it('유효한 제목과 설명을 통과시킨다', () => {
    const r = createTaskSchema.safeParse({ title: '업무 제목', description: '상세 설명', assigneeId: null })
    expect(r.success).toBe(true)
  })

  it('빈 제목을 거른다', () => {
    const r = createTaskSchema.safeParse({ title: '', description: '', assigneeId: null })
    expect(r.success).toBe(false)
  })
})

describe('updateTaskSchema', () => {
  it('제목과 설명 수정 입력을 통과시킨다', () => {
    const r = updateTaskSchema.safeParse({ title: '수정 제목', description: '수정 설명', assigneeId: 'user_1' })
    expect(r.success).toBe(true)
  })
})

describe('changeTaskStatusSchema', () => {
  it('허용된 상태를 통과시킨다', () => {
    const r = changeTaskStatusSchema.safeParse({ status: 'DONE' })
    expect(r.success).toBe(true)
  })

  it('허용되지 않은 상태를 거른다', () => {
    const r = changeTaskStatusSchema.safeParse({ status: 'ARCHIVED' })
    expect(r.success).toBe(false)
  })
})
