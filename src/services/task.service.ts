import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/appError.js";
import { notifyTaskCompleted } from "./notification.service.js";
import type {
  CreateTaskInput,
  AssignTaskInput,
  TaskStatusFilter,
} from "../schemas/task.schema.js";

const assignmentsInclude = {
  assignments: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          lastName: true,
          email: true,
        },
      },
    },
  },
} satisfies Prisma.TaskInclude;

export const createTask = async (data: CreateTaskInput) => {
  return prisma.task.create({ data });
};

export const assignUsersToTask = async (
  taskId: number,
  { userIds }: AssignTaskInput,
) => {
  const task = await prisma.task.findUnique({ where: { id: taskId } });

  if (!task) {
    throw new AppError(404, "NOT_FOUND", "Tarea no encontrada");
  }

  const uniqueUserIds = [...new Set(userIds)];

  const usersCount = await prisma.user.count({
    where: { id: { in: uniqueUserIds } },
  });

  if (usersCount !== uniqueUserIds.length) {
    throw new AppError(400, "BAD_REQUEST", "Uno o más usuarios no existen");
  }

  await prisma.taskAssignment.createMany({
    data: uniqueUserIds.map((userId) => ({ taskId, userId })),
    skipDuplicates: true,
  });

  return prisma.task.findUnique({
    where: { id: taskId },
    include: assignmentsInclude,
  });
};

export const getTasks = async (status?: TaskStatusFilter) => {
  return prisma.task.findMany({
    where: status ? { status } : undefined,
    include: assignmentsInclude,
    orderBy: { createdAt: "desc" },
  });
};

export const getTaskById = async (taskId: number) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: assignmentsInclude,
  });

  if (!task) {
    throw new AppError(404, "NOT_FOUND", "Tarea no encontrada");
  }

  return task;
};

export const completeTask = async (taskId: number, userId: number) => {
  return prisma.$transaction(async (tx: any) => {
    const rows = await tx.$queryRaw<
      { id: number; status: string; title: string }[]
    >`SELECT * FROM "tasks" WHERE id = ${taskId} FOR UPDATE`;

    if (rows.length === 0) {
      throw new AppError(404, "NOT_FOUND", "Tarea no encontrada");
    }

    if (rows[0].status === "archived") {
      throw new AppError(
        400,
        "TASK_ALREADY_ARCHIVED",
        "La tarea ya está completada",
      );
    }

    const assignment = await tx.taskAssignment.findFirst({
      where: { taskId, userId },
    });

    if (!assignment) {
      throw new AppError(
        400,
        "BAD_REQUEST",
        "El usuario no está asignado a esta tarea",
      );
    }

    if (assignment.completed) {
      throw new AppError(
        409,
        "TASK_ALREADY_COMPLETED",
        "El usuario ya completó esta tarea",
      );
    }

    await tx.taskAssignment.update({
      where: { id: assignment.id },
      data: { completed: true, completedAt: new Date() },
    });

    const pendingCount = await tx.taskAssignment.count({
      where: { taskId, completed: false },
    });

    let taskArchived = false;

    if (pendingCount === 0) {
      await tx.task.update({
        where: { id: taskId },
        data: { status: "archived", archivedAt: new Date() },
      });
      taskArchived = true;
    }

    if (taskArchived) {
      void notifyTaskCompleted(taskId, rows[0].title, new Date());
    }

    return { message: "Participación completada", taskArchived };
  });
};
