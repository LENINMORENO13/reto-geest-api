import { Router } from "express";
import {
  createTask,
  assignUsersToTask,
  getTasks,
  getTaskById,
  completeTask,
  getTaskNotifications,
} from "../controllers/task.controller.js";
import { idempotencyMiddleware } from "../middlewares/idempotency.middleware.js";

const router = Router();

router.post("/", createTask);
router.post("/:idTask/assign", assignUsersToTask);
router.post("/:idTask/complete", idempotencyMiddleware, completeTask);
router.get("/", getTasks);
router.get("/:idTask", getTaskById);
router.get("/:idTask/notifications", getTaskNotifications);

export default router;
