import express, { Application } from "express";
import { errorHandler } from "./middlewares/errorHandler.js";
import userRoutes from "./routes/user.routes.js";
import taskRoutes from './routes/task.routes.js';
import {idempotencyMiddleware} from './middlewares/idempotency.middleware.js'

const app: Application = express();

// Middlewares base
app.use(express.json());

app.use("/users", userRoutes);
app.use('/tasks', taskRoutes);
app.use(idempotencyMiddleware)

// Manejador global de errores (DEBE ir siempre al final, después de las rutas)
app.use(errorHandler);

export default app;
