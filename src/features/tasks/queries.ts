import 'server-only'
import { prisma } from '@/lib/prisma'

export async function listTasks(q = '') {
  return prisma.task.findMany({
    where: q
      ? {
          OR: [{ title: { contains: q } }, { description: { contains: q } }],
        }
      : undefined,
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      updatedAt: true,
      author: {
        select: {
          name: true,
          email: true,
        },
      },
      assignee: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  })
}

export async function getTaskById(id: string) {
  return prisma.task.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      authorId: true,
      assigneeId: true,
      createdAt: true,
      updatedAt: true,
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignee: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      comments: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          content: true,
          createdAt: true,
          author: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  })
}
