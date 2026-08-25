import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/appError.js";
import type { CreateUserInput } from "../schemas/user.schema.js";

export const createUser = async (data: CreateUserInput) => {
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existing) {
    throw new AppError(
      409,
      "EMAIL_IN_USE",
      `El email '${data.email}' ya está registrado.`,
    );
  }

  try {
    return await prisma.user.create({ data });
  } catch (error: any) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "EMAIL_IN_USE",
        `El email '${data.email}' ya está registrado.`,
      );
    }
    throw error;
  }
};

export const getUsers = async () => {
  return prisma.user.findMany({
    include: {
      tasks: {
        where: { completed: false },
        include: { task: true },
      },
    },
  });
};

export const getUserTasks = async (userId: number) => {
  return prisma.taskAssignment.findMany({
    where: { userId },
    include: { task: true },
  });
};
