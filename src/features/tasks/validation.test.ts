import { describe, expect, it } from 'vitest'
import { createCommentSchema } from './validation'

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
