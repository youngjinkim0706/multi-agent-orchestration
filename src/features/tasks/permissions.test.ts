import { describe, expect, it } from 'vitest'
import { canEditTask, canChangeTaskStatus } from './permissions'

const task = {
  authorId: 'author_1',
  assigneeId: 'assignee_1',
}

describe('canEditTask', () => {
  it('등록자는 수정 가능', () => {
    expect(canEditTask(task, 'author_1')).toBe(true)
  })

  it('담당자는 수정 불가', () => {
    expect(canEditTask(task, 'assignee_1')).toBe(false)
  })
})

describe('canChangeTaskStatus', () => {
  it('등록자는 상태 변경 가능', () => {
    expect(canChangeTaskStatus(task, 'author_1')).toBe(true)
  })

  it('담당자는 상태 변경 가능', () => {
    expect(canChangeTaskStatus(task, 'assignee_1')).toBe(true)
  })

  it('제3자는 상태 변경 불가', () => {
    expect(canChangeTaskStatus(task, 'other_1')).toBe(false)
  })
})
