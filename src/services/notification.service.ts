import { prisma } from "../lib/prisma.js";

const MAX_ATTEMPTS = 3;

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const notifyTaskCompleted = async (
  taskId: number,
  title: string,
  archivedAt: Date,
): Promise<void> => {
  const url = process.env.NOTIFY_URL;

  if (!url) {
    return;
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let httpStatus: number | null = null;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, title, archivedAt }),
      });

      httpStatus = response.status;

      if (response.status < 500) {
        break;
      }
    } catch {
      httpStatus = null;
    } finally {
      await prisma.notificationAttempt.create({
        data: {
          taskId,
          attemptNumber: attempt,
          httpStatus,
        },
      });
    }

    if (attempt < MAX_ATTEMPTS) {
      await sleep(1000 * 2 ** (attempt - 1));
    }
  }
};

export const getTaskNotifications = async (taskId: number) => {
  return prisma.notificationAttempt.findMany({
    where: { taskId },
    orderBy: { createdAt: "desc" },
  });
};
