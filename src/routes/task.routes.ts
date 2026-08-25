import { Router } from "express";
import {
  createTask,
  assignUsersToTask,
  getTasks,
  getTaskById,
  completeTask,
  getTaskNotifications,
  getTaskAiPlan,
} from "../controllers/task.controller.js";
import { idempotencyMiddleware } from "../middlewares/idempotency.middleware.js";

const router = Router();

router.post("/", idempotencyMiddleware, createTask);
router.post("/:idTask/assign", idempotencyMiddleware, assignUsersToTask);
router.post("/:idTask/complete", idempotencyMiddleware, completeTask);
router.get("/", getTasks);
router.get("/:idTask", getTaskById);
router.get("/:idTask/notifications", getTaskNotifications);
router.get("/:idTask/ai-plan", getTaskAiPlan);

export default router;
