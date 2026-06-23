export function canEditTask(task: { authorId: string }, userId: string) {
  return task.authorId === userId
}

export function canChangeTaskStatus(task: { authorId: string; assigneeId: string | null }, userId: string) {
  return task.authorId === userId || task.assigneeId === userId
}
