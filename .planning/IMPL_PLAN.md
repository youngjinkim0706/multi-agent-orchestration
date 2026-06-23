# Task Management MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 인증이 이미 있는 보일러플레이트 위에 `Task`, `Comment`, 상태 전이, 역할 권한, 목록/상세/검색까지 포함한 업무 관리 MVP를 추가한다.

**Architecture:** Prisma에 `Task`/`Comment`/`TaskStatus`를 추가하고, 기존 `src/features/<domain>` 패턴을 따라 `src/features/tasks`로 도메인을 묶는다. 서버 액션은 검증과 권한 체크를 담당하고, App Router 페이지는 목록/상세/생성 화면만 얇게 유지한다.

**Tech Stack:** Next.js 16 App Router, React 19, Prisma + SQLite, Zod, Server Actions, Vitest

---

## Scope Check

이번 범위는 서로 연결된 하나의 서브시스템이다.

- Chunk 1: Task CRUD + 상태 머신
- Chunk 2: 상태 전이 권한 + 역할 규칙
- Chunk 3: Comment + 목록/검색

분리 구현은 가능하지만, 데이터 모델과 상세 화면이 공유되므로 하나의 구현 계획으로 유지한다.

## File Structure

### Create

- `src/features/tasks/validation.ts`
  - Task 생성/수정/상태 변경/검색/코멘트 입력 스키마
- `src/features/tasks/validation.test.ts`
  - 도메인 검증 테스트
- `src/features/tasks/queries.ts`
  - 목록/상세/검색 조회 함수
- `src/features/tasks/actions.ts`
  - Task 생성, 수정, 상태 변경, 코멘트 작성 서버 액션
- `src/features/tasks/permissions.ts`
  - 등록자/담당자 권한 판단 함수
- `src/features/tasks/permissions.test.ts`
  - 권한 규칙 테스트
- `src/features/tasks/components/TaskForm.tsx`
  - Task 생성/수정 폼
- `src/features/tasks/components/TaskStatusBadge.tsx`
  - 상태 뱃지
- `src/features/tasks/components/TaskStatusForm.tsx`
  - 상태 변경 폼
- `src/features/tasks/components/TaskList.tsx`
  - 목록 렌더링
- `src/features/tasks/components/TaskSearchForm.tsx`
  - 검색 입력 폼
- `src/features/tasks/components/CommentForm.tsx`
  - 코멘트 작성 폼
- `src/features/tasks/components/CommentList.tsx`
  - 코멘트 목록 렌더링
- `src/app/(protected)/tasks/page.tsx`
  - 작업 목록 + 검색
- `src/app/(protected)/tasks/new/page.tsx`
  - 작업 생성
- `src/app/(protected)/tasks/[id]/page.tsx`
  - 작업 상세 + 상태 변경 + 코멘트

### Modify

- `prisma/schema.prisma`
  - `TaskStatus` enum, `Task`, `Comment`, `User` 역참조 추가
- `prisma/seed.ts`
  - 데모 Task/Comment 시드 추가
- `src/app/(protected)/layout.tsx`
  - 내비게이션에 `작업` 링크 추가
- `src/app/(protected)/dashboard/page.tsx`
  - 간단한 task 요약 또는 `작업 보기` 링크 추가
- `README.md`
  - Task/Comment 기능과 실행 흐름 반영
- `docs/prd.md`
  - 구현 후 결정 반영이 필요하면 추후 갱신

### Test Strategy

- 스키마 검증은 Vitest 단위 테스트
- 권한 판단은 Vitest 단위 테스트
- Prisma 조회/서버 액션은 현재 저장소 패턴에 맞춰 최소한의 단위 테스트 또는 함수 레벨 테스트
- 전체 구현 후 `npm run test`

---

## Chunk 1 — Task CRUD + 상태 머신

### Task 1: Prisma 데이터 모델 추가

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `prisma/seed.ts`

- [ ] **Step 1: 스키마 초안 작성**

`prisma/schema.prisma`에 아래 구조를 추가한다.

```prisma
enum TaskStatus {
  PENDING
  IN_PROGRESS
  DONE
}

model Task {
  id          String      @id @default(cuid())
  title       String
  description String?
  status      TaskStatus  @default(PENDING)
  authorId    String
  assigneeId  String?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  author      User        @relation("TasksAuthored", fields: [authorId], references: [id], onDelete: Cascade)
  assignee    User?       @relation("TasksAssigned", fields: [assigneeId], references: [id], onDelete: SetNull)
  comments    Comment[]

  @@index([status, updatedAt])
  @@index([authorId])
  @@index([assigneeId])
}

model Comment {
  id        String   @id @default(cuid())
  content   String
  taskId    String
  authorId  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  task      Task     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  author    User     @relation(fields: [authorId], references: [id], onDelete: Cascade)

  @@index([taskId, createdAt])
  @@index([authorId])
}

model User {
  id             String   @id @default(cuid())
  email          String   @unique
  passwordHash   String
  name           String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  tasksAuthored  Task[]   @relation("TasksAuthored")
  tasksAssigned  Task[]   @relation("TasksAssigned")
  comments       Comment[]
}
```

- [ ] **Step 2: Prisma 포맷과 검증 실행**

Run: `npx prisma format && npx prisma validate`  
Expected: `Prisma schema loaded` 와 `The schema ... is valid`

- [ ] **Step 3: 데모 시드 초안 추가**

`prisma/seed.ts`에 기존 demo user를 재사용해 Task/Comment를 넣는다.

```ts
const demo = await prisma.user.upsert({
  where: { email: 'demo@example.com' },
  update: {},
  create: {
    email: 'demo@example.com',
    name: '데모 사용자',
    passwordHash: await hashPassword('password123'),
  },
})

const task = await prisma.task.upsert({
  where: { id: 'demo-task-1' },
  update: {},
  create: {
    id: 'demo-task-1',
    title: '첫 업무 등록',
    description: '업무 관리 MVP 기본 흐름 점검',
    status: 'PENDING',
    authorId: demo.id,
    assigneeId: demo.id,
  },
})

await prisma.comment.upsert({
  where: { id: 'demo-comment-1' },
  update: {},
  create: {
    id: 'demo-comment-1',
    taskId: task.id,
    authorId: demo.id,
    content: '이 코멘트가 상세 화면에 보여야 합니다.',
  },
})
```

- [ ] **Step 4: DB 반영 확인**

Run: `npm run db:push && npm run db:seed`  
Expected: SQLite push 완료 후 seed 성공

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/seed.ts
git commit -m "feat: add task and comment prisma models"
```

### Task 2: Task 입력 검증 스키마 추가

**Files:**
- Create: `src/features/tasks/validation.ts`
- Create: `src/features/tasks/validation.test.ts`

- [ ] **Step 1: failing test 작성**

`src/features/tasks/validation.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import {
  createTaskSchema,
  updateTaskSchema,
  taskSearchSchema,
} from './validation'

describe('createTaskSchema', () => {
  it('유효한 제목과 설명을 통과시킨다', () => {
    const r = createTaskSchema.safeParse({
      title: '업무 제목',
      description: '상세 설명',
      assigneeId: null,
    })
    expect(r.success).toBe(true)
  })

  it('빈 제목을 거른다', () => {
    const r = createTaskSchema.safeParse({
      title: '',
      description: '',
      assigneeId: null,
    })
    expect(r.success).toBe(false)
  })
})

describe('updateTaskSchema', () => {
  it('제목과 설명 수정 입력을 통과시킨다', () => {
    const r = updateTaskSchema.safeParse({
      title: '수정 제목',
      description: '수정 설명',
      assigneeId: 'user_1',
    })
    expect(r.success).toBe(true)
  })
})

describe('taskSearchSchema', () => {
  it('빈 검색어를 허용한다', () => {
    const r = taskSearchSchema.safeParse({ q: '' })
    expect(r.success).toBe(true)
  })
})
```

- [ ] **Step 2: 테스트가 실패하는지 확인**

Run: `npx vitest run src/features/tasks/validation.test.ts`  
Expected: FAIL with `Cannot find module './validation'`

- [ ] **Step 3: 최소 구현 작성**

`src/features/tasks/validation.ts`

```ts
import { z } from 'zod'

export const taskTitle = z.string().trim().min(1, '제목을 입력하세요').max(100, '제목은 100자 이하여야 합니다')
export const taskDescription = z
  .string()
  .trim()
  .max(2000, '설명은 2000자 이하여야 합니다')
  .optional()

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

export const taskSearchSchema = z.object({
  q: z.string().trim().max(100).default(''),
})
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run src/features/tasks/validation.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/validation.ts src/features/tasks/validation.test.ts
git commit -m "feat: add task validation schemas"
```

### Task 3: Task 조회 함수 추가

**Files:**
- Create: `src/features/tasks/queries.ts`

- [ ] **Step 1: 목록/상세 조회 시그니처 작성**

`src/features/tasks/queries.ts`

```ts
import 'server-only'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'

export const listTasks = cache(async (q?: string) => {
  return prisma.task.findMany({
    where: q
      ? {
          OR: [
            { title: { contains: q } },
            { description: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { updatedAt: 'desc' },
    include: {
      author: { select: { id: true, email: true, name: true } },
      assignee: { select: { id: true, email: true, name: true } },
      _count: { select: { comments: true } },
    },
  })
})

export const getTaskById = cache(async (id: string) => {
  return prisma.task.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, email: true, name: true } },
      assignee: { select: { id: true, email: true, name: true } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: { select: { id: true, email: true, name: true } },
        },
      },
    },
  })
})
```

- [ ] **Step 2: 타입 체크**

Run: `npx tsc --noEmit`  
Expected: no errors from `src/features/tasks/queries.ts`

- [ ] **Step 3: Commit**

```bash
git add src/features/tasks/queries.ts
git commit -m "feat: add task queries"
```

### Task 4: Task 생성/수정 액션 추가

**Files:**
- Create: `src/features/tasks/actions.ts`
- Modify: `src/lib/forms.ts`

- [ ] **Step 1: 액션용 반환 타입 재사용 확인**

기존 `FormState`를 그대로 사용한다. 별도 수정이 필요 없다면 `src/lib/forms.ts`는 건드리지 않는다.

```ts
export type FormState =
  | {
      error?: string
      success?: string
      fieldErrors?: Record<string, string[] | undefined>
    }
  | undefined
```

- [ ] **Step 2: createTask 액션 작성**

`src/features/tasks/actions.ts`

```ts
'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import type { FormState } from '@/lib/forms'
import { getCurrentUser } from '@/features/users/queries'
import { createTaskSchema, updateTaskSchema } from './validation'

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
      description: parsed.data.description || null,
      authorId: user.id,
      assigneeId: parsed.data.assigneeId || null,
    },
  })

  revalidatePath('/tasks')
  redirect(`/tasks/${task.id}`)
}
```

- [ ] **Step 3: updateTask 액션 작성**

같은 파일에 아래를 추가한다.

```ts
export async function updateTask(taskId: string, _prev: FormState, formData: FormData): Promise<FormState> {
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
  if (task.authorId !== user.id) return { error: '등록자만 작업을 수정할 수 있습니다.' }

  await prisma.task.update({
    where: { id: taskId },
    data: {
      title: parsed.data.title,
      description: parsed.data.description || null,
      assigneeId: parsed.data.assigneeId || null,
    },
  })

  revalidatePath('/tasks')
  revalidatePath(`/tasks/${taskId}`)
  return { success: '작업이 저장되었습니다.' }
}
```

- [ ] **Step 4: 타입 체크**

Run: `npx tsc --noEmit`  
Expected: no errors

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/actions.ts
git commit -m "feat: add task create and update actions"
```

### Task 5: Task UI 기본 화면 추가

**Files:**
- Create: `src/features/tasks/components/TaskForm.tsx`
- Create: `src/features/tasks/components/TaskStatusBadge.tsx`
- Create: `src/features/tasks/components/TaskList.tsx`
- Create: `src/app/(protected)/tasks/page.tsx`
- Create: `src/app/(protected)/tasks/new/page.tsx`
- Create: `src/app/(protected)/tasks/[id]/page.tsx`
- Modify: `src/app/(protected)/layout.tsx`

- [ ] **Step 1: TaskStatusBadge 작성**

`src/features/tasks/components/TaskStatusBadge.tsx`

```tsx
import type { TaskStatus } from '@prisma/client'

const labelMap: Record<TaskStatus, string> = {
  PENDING: '대기',
  IN_PROGRESS: '진행',
  DONE: '완료',
}

const classMap: Record<TaskStatus, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  DONE: 'bg-green-100 text-green-700',
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`rounded px-2 py-1 text-xs font-medium ${classMap[status]}`}>{labelMap[status]}</span>
}
```

- [ ] **Step 2: TaskForm 작성**

`src/features/tasks/components/TaskForm.tsx`

```tsx
'use client'

import { useActionState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { FieldError } from '@/components/ui/FieldError'
import type { FormState } from '@/lib/forms'

export function TaskForm({
  action,
  defaultValues,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>
  defaultValues?: { title?: string; description?: string; assigneeId?: string | null }
}) {
  const [state, formAction, pending] = useActionState(action, undefined)

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Input name="title" placeholder="제목" defaultValue={defaultValues?.title ?? ''} />
        <FieldError messages={state?.fieldErrors?.title} />
      </div>
      <div>
        <textarea
          name="description"
          placeholder="설명"
          defaultValue={defaultValues?.description ?? ''}
          className="min-h-32 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        <FieldError messages={state?.fieldErrors?.description} />
      </div>
      <div>
        <Input name="assigneeId" placeholder="담당자 ID (선택)" defaultValue={defaultValues?.assigneeId ?? ''} />
        <FieldError messages={state?.fieldErrors?.assigneeId} />
      </div>
      {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button disabled={pending}>{pending ? '저장 중...' : '저장'}</Button>
    </form>
  )
}
```

- [ ] **Step 3: TaskList 작성**

`src/features/tasks/components/TaskList.tsx`

```tsx
import Link from 'next/link'
import { TaskStatusBadge } from './TaskStatusBadge'

export function TaskList({
  tasks,
}: {
  tasks: Array<{
    id: string
    title: string
    status: 'PENDING' | 'IN_PROGRESS' | 'DONE'
    author: { name: string | null; email: string }
    assignee: { name: string | null; email: string } | null
    _count: { comments: number }
  }>
}) {
  return (
    <ul className="space-y-3">
      {tasks.map((task) => (
        <li key={task.id} className="rounded-md border p-4">
          <Link href={`/tasks/${task.id}`} className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="font-medium">{task.title}</p>
              <p className="text-sm text-gray-600">
                등록자: {task.author.name ?? task.author.email} / 담당자: {task.assignee?.name ?? task.assignee?.email ?? '미지정'}
              </p>
              <p className="text-xs text-gray-500">코멘트 {task._count.comments}개</p>
            </div>
            <TaskStatusBadge status={task.status} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
```

- [ ] **Step 4: 목록/생성/상세 페이지 골격 작성**

`src/app/(protected)/tasks/page.tsx`

```tsx
import Link from 'next/link'
import { listTasks } from '@/features/tasks/queries'
import { TaskList } from '@/features/tasks/components/TaskList'
import { Button } from '@/components/ui/Button'

export default async function TasksPage() {
  const tasks = await listTasks()

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">작업</h1>
        <Link href="/tasks/new">
          <Button>새 작업</Button>
        </Link>
      </div>
      <TaskList tasks={tasks} />
    </main>
  )
}
```

`src/app/(protected)/tasks/new/page.tsx`

```tsx
import { TaskForm } from '@/features/tasks/components/TaskForm'
import { createTask } from '@/features/tasks/actions'

export default function NewTaskPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-xl font-bold">새 작업</h1>
      <TaskForm action={createTask} />
    </main>
  )
}
```

`src/app/(protected)/tasks/[id]/page.tsx`

```tsx
import { notFound } from 'next/navigation'
import { getTaskById } from '@/features/tasks/queries'
import { TaskStatusBadge } from '@/features/tasks/components/TaskStatusBadge'

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const task = await getTaskById(id)
  if (!task) notFound()

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold">{task.title}</h1>
        <TaskStatusBadge status={task.status} />
      </div>
      <p className="whitespace-pre-wrap text-sm text-gray-700">{task.description || '설명 없음'}</p>
    </main>
  )
}
```

- [ ] **Step 5: 내비게이션 링크 추가**

`src/app/(protected)/layout.tsx`의 링크 목록에 아래를 넣는다.

```tsx
<Link href="/tasks" className="font-medium hover:underline">
  작업
</Link>
```

- [ ] **Step 6: 타입 체크와 기본 테스트**

Run: `npx tsc --noEmit && npm run test`  
Expected: typecheck 통과, 기존 + 신규 validation 테스트 통과

- [ ] **Step 7: Commit**

```bash
git add src/features/tasks src/app/'(protected)'/tasks src/app/'(protected)'/layout.tsx
git commit -m "feat: add task CRUD pages and components"
```

---

## Chunk 2 — 상태 전이(대기·진행·완료) + 역할 권한

### Task 6: 권한 함수와 테스트 추가

**Files:**
- Create: `src/features/tasks/permissions.ts`
- Create: `src/features/tasks/permissions.test.ts`

- [ ] **Step 1: failing test 작성**

`src/features/tasks/permissions.test.ts`

```ts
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
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/features/tasks/permissions.test.ts`  
Expected: FAIL with missing module

- [ ] **Step 3: 최소 구현 작성**

`src/features/tasks/permissions.ts`

```ts
export function canEditTask(task: { authorId: string }, userId: string) {
  return task.authorId === userId
}

export function canChangeTaskStatus(task: { authorId: string; assigneeId: string | null }, userId: string) {
  return task.authorId === userId || task.assigneeId === userId
}
```

- [ ] **Step 4: 테스트 통과**

Run: `npx vitest run src/features/tasks/permissions.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/permissions.ts src/features/tasks/permissions.test.ts
git commit -m "feat: add task permission rules"
```

### Task 7: 상태 전이 스키마와 액션 추가

**Files:**
- Modify: `src/features/tasks/validation.ts`
- Modify: `src/features/tasks/validation.test.ts`
- Modify: `src/features/tasks/actions.ts`

- [ ] **Step 1: failing test에 상태 전이 스키마 추가**

`src/features/tasks/validation.test.ts`에 아래를 추가한다.

```ts
import { changeTaskStatusSchema } from './validation'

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
```

- [ ] **Step 2: 스키마 추가**

`src/features/tasks/validation.ts`에 아래를 추가한다.

```ts
export const changeTaskStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'DONE']),
})
```

- [ ] **Step 3: 상태 변경 액션 추가**

`src/features/tasks/actions.ts`

```ts
import { changeTaskStatusSchema } from './validation'
import { canChangeTaskStatus } from './permissions'

export async function changeTaskStatus(taskId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const parsed = changeTaskStatusSchema.safeParse({
    status: formData.get('status'),
  })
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
```

- [ ] **Step 4: 검증 테스트 재실행**

Run: `npx vitest run src/features/tasks/validation.test.ts src/features/tasks/permissions.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/validation.ts src/features/tasks/validation.test.ts src/features/tasks/actions.ts
git commit -m "feat: add task status transition action"
```

### Task 8: 상태 변경 폼과 상세 화면 권한 반영

**Files:**
- Create: `src/features/tasks/components/TaskStatusForm.tsx`
- Modify: `src/app/(protected)/tasks/[id]/page.tsx`

- [ ] **Step 1: TaskStatusForm 작성**

`src/features/tasks/components/TaskStatusForm.tsx`

```tsx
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
    </form>
  )
}
```

- [ ] **Step 2: 상세 화면에 권한 반영**

`src/app/(protected)/tasks/[id]/page.tsx`

```tsx
import { getCurrentUser } from '@/features/users/queries'
import { TaskStatusForm } from '@/features/tasks/components/TaskStatusForm'
import { changeTaskStatus } from '@/features/tasks/actions'
import { canChangeTaskStatus } from '@/features/tasks/permissions'

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [task, user] = await Promise.all([getTaskById(id), getCurrentUser()])
  if (!task) notFound()

  const canChange = user ? canChangeTaskStatus(task, user.id) : false

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold">{task.title}</h1>
        <TaskStatusBadge status={task.status} />
      </div>

      {canChange ? <TaskStatusForm action={changeTaskStatus.bind(null, task.id)} defaultStatus={task.status} /> : null}

      <p className="text-sm text-gray-600">
        등록자: {task.author.name ?? task.author.email} / 담당자: {task.assignee?.name ?? task.assignee?.email ?? '미지정'}
      </p>
      <p className="whitespace-pre-wrap text-sm text-gray-700">{task.description || '설명 없음'}</p>
    </main>
  )
}
```

- [ ] **Step 3: 타입 체크**

Run: `npx tsc --noEmit`  
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add src/features/tasks/components/TaskStatusForm.tsx src/app/'(protected)'/tasks/'[id]'/page.tsx
git commit -m "feat: add task status update UI"
```

---

## Chunk 3 — Comment + 목록/검색

### Task 9: 코멘트 입력 검증과 액션 추가

**Files:**
- Modify: `src/features/tasks/validation.ts`
- Modify: `src/features/tasks/validation.test.ts`
- Modify: `src/features/tasks/actions.ts`

- [ ] **Step 1: failing test에 comment 스키마 추가**

`src/features/tasks/validation.test.ts`에 아래를 추가한다.

```ts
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
```

- [ ] **Step 2: 스키마 추가**

`src/features/tasks/validation.ts`

```ts
export const createCommentSchema = z.object({
  content: z.string().trim().min(1, '코멘트를 입력하세요').max(2000, '코멘트는 2000자 이하여야 합니다'),
})
```

- [ ] **Step 3: 코멘트 작성 액션 추가**

`src/features/tasks/actions.ts`

```ts
import { createCommentSchema } from './validation'

export async function createComment(taskId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const parsed = createCommentSchema.safeParse({
    content: formData.get('content'),
  })
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors }

  const task = await prisma.task.findUnique({ where: { id: taskId }, select: { id: true } })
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
```

- [ ] **Step 4: 검증 테스트 재실행**

Run: `npx vitest run src/features/tasks/validation.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/validation.ts src/features/tasks/validation.test.ts src/features/tasks/actions.ts
git commit -m "feat: add comment create action"
```

### Task 10: 코멘트 UI 추가

**Files:**
- Create: `src/features/tasks/components/CommentForm.tsx`
- Create: `src/features/tasks/components/CommentList.tsx`
- Modify: `src/app/(protected)/tasks/[id]/page.tsx`

- [ ] **Step 1: CommentForm 작성**

`src/features/tasks/components/CommentForm.tsx`

```tsx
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
```

- [ ] **Step 2: CommentList 작성**

`src/features/tasks/components/CommentList.tsx`

```tsx
export function CommentList({
  comments,
}: {
  comments: Array<{
    id: string
    content: string
    createdAt: Date
    author: { name: string | null; email: string }
  }>
}) {
  return (
    <ul className="space-y-3">
      {comments.map((comment) => (
        <li key={comment.id} className="rounded-md border p-4">
          <p className="text-sm font-medium">{comment.author.name ?? comment.author.email}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{comment.content}</p>
          <p className="mt-2 text-xs text-gray-500">{comment.createdAt.toLocaleString('ko-KR')}</p>
        </li>
      ))}
    </ul>
  )
}
```

- [ ] **Step 3: 상세 화면에 코멘트 영역 추가**

`src/app/(protected)/tasks/[id]/page.tsx`

```tsx
import { createComment } from '@/features/tasks/actions'
import { CommentForm } from '@/features/tasks/components/CommentForm'
import { CommentList } from '@/features/tasks/components/CommentList'

// main 내부 하단에 추가
<section className="space-y-4">
  <h2 className="text-lg font-semibold">코멘트</h2>
  <CommentForm action={createComment.bind(null, task.id)} />
  <CommentList comments={task.comments} />
</section>
```

- [ ] **Step 4: 타입 체크**

Run: `npx tsc --noEmit`  
Expected: no errors

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/components/CommentForm.tsx src/features/tasks/components/CommentList.tsx src/app/'(protected)'/tasks/'[id]'/page.tsx
git commit -m "feat: add task comments UI"
```

### Task 11: 목록 검색 추가

**Files:**
- Create: `src/features/tasks/components/TaskSearchForm.tsx`
- Modify: `src/app/(protected)/tasks/page.tsx`
- Modify: `src/features/tasks/queries.ts`

- [ ] **Step 1: 검색 폼 작성**

`src/features/tasks/components/TaskSearchForm.tsx`

```tsx
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export function TaskSearchForm({ defaultQuery = '' }: { defaultQuery?: string }) {
  return (
    <form className="flex gap-2">
      <Input name="q" placeholder="제목 또는 설명 검색" defaultValue={defaultQuery} />
      <Button type="submit">검색</Button>
    </form>
  )
}
```

- [ ] **Step 2: 목록 페이지에 searchParams 연결**

`src/app/(protected)/tasks/page.tsx`

```tsx
import { taskSearchSchema } from '@/features/tasks/validation'
import { TaskSearchForm } from '@/features/tasks/components/TaskSearchForm'

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const raw = await searchParams
  const parsed = taskSearchSchema.parse({ q: raw.q ?? '' })
  const tasks = await listTasks(parsed.q)

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">작업</h1>
        <Link href="/tasks/new">
          <Button>새 작업</Button>
        </Link>
      </div>
      <TaskSearchForm defaultQuery={parsed.q} />
      <TaskList tasks={tasks} />
    </main>
  )
}
```

- [ ] **Step 3: SQLite 호환 검색 확인**

`src/features/tasks/queries.ts`의 검색 where 절은 그대로 유지하되, 대소문자 옵션 없이 간단히 둔다.

```ts
where: q
  ? {
      OR: [{ title: { contains: q } }, { description: { contains: q } }],
    }
  : undefined
```

- [ ] **Step 4: 타입 체크와 전체 테스트**

Run: `npx tsc --noEmit && npm run test`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/components/TaskSearchForm.tsx src/app/'(protected)'/tasks/page.tsx src/features/tasks/queries.ts
git commit -m "feat: add task search"
```

### Task 12: 문서와 진입점 정리

**Files:**
- Modify: `README.md`
- Modify: `src/app/(protected)/dashboard/page.tsx`

- [ ] **Step 1: 대시보드에서 작업 진입 링크 추가**

`src/app/(protected)/dashboard/page.tsx`

```tsx
import Link from 'next/link'

// main 하단에 추가
<p className="text-sm">
  <Link href="/tasks" className="font-medium text-blue-600 hover:underline">
    작업 보러 가기
  </Link>
</p>
```

- [ ] **Step 2: README 기능 설명 갱신**

`README.md`의 기능 설명을 아래처럼 확장한다.

```md
## 포함 기능

- 이메일/비밀번호 인증
- 프로필 수정 / 비밀번호 변경 / 회원 탈퇴
- Task 생성 / 목록 / 상세
- Task 상태 관리: 대기 / 진행 / 완료
- 등록자 / 담당자 기반 권한
- Task Comment 작성 및 조회
```

- [ ] **Step 3: 최종 검증**

Run: `npm run test && npm run build`  
Expected: 테스트 통과, Next.js 프로덕션 빌드 성공

- [ ] **Step 4: Commit**

```bash
git add README.md src/app/'(protected)'/dashboard/page.tsx
git commit -m "docs: document task management MVP"
```

---

## Self-Review

### 1. Spec coverage

- Task 생성: Task 4, Task 5
- Task 목록/상세: Task 3, Task 5
- 상태 3단계: Task 1, Task 7, Task 8
- 등록자/담당자 권한: Task 6, Task 7, Task 8
- Comment: Task 9, Task 10
- 목록 검색: Task 11

누락 없음.

### 2. Placeholder scan

- `TODO`, `TBD`, `implement later` 없음
- 각 작업에 실제 파일 경로, 코드, 명령 포함
- 테스트 명령 포함

### 3. Type consistency

- 상태값은 전 구간 `PENDING | IN_PROGRESS | DONE`
- 액션 반환은 전 구간 `FormState`
- 권한 함수명은 `canEditTask`, `canChangeTaskStatus`
- Comment 생성 스키마/액션 명은 `createCommentSchema`, `createComment`

문서 내 일관성 유지.

## Execution Handoff

Plan complete and saved to `.planning/IMPL_PLAN.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?

