import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10)
  const demo = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: { email: 'demo@example.com', name: '데모 유저', passwordHash },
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

  console.log('✅ 데모 유저 준비 완료: demo@example.com / password123')
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
