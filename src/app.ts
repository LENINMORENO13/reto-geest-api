import express, { Application } from "express";
import { errorHandler } from "./middlewares/errorHandler.js";
import userRoutes from "./routes/user.routes.js";
import taskRoutes from './routes/task.routes.js';

const app: Application = express();

// Middlewares base
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    status: 'online',
    message: 'Geest Challenge API is running',
    version: '1.0.0'
  });
});

app.use("/users", userRoutes);
app.use('/tasks', taskRoutes);

// Manejador global de errores (DEBE ir siempre al final, después de las rutas)
app.use(errorHandler);

export default app;
