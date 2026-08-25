import { Router } from 'express';
import { createUser, getUsers, getUserTasks } from '../controllers/user.controller.js';
import { idempotencyMiddleware } from '../middlewares/idempotency.middleware.js';

const router = Router();

router.post('/', idempotencyMiddleware, createUser);
router.get('/', getUsers);
router.get('/:idUser/tasks', getUserTasks);

export default router;
