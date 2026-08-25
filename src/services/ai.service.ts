import { GoogleGenAI, Type } from "@google/genai";
import { AppError } from "../utils/appError.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface TaskPlanStep {
  step: string;
  estimatedMinutes: number;
}

export interface TaskPlan {
  steps: TaskPlanStep[];
  totalEstimatedMinutes: number;
}

const isTaskPlan = (value: unknown): value is TaskPlan => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const { steps, totalEstimatedMinutes } = value as Record<string, unknown>;

  return (
    Array.isArray(steps) &&
    steps.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>).step === "string" &&
        typeof (item as Record<string, unknown>).estimatedMinutes ===
          "number",
    ) &&
    typeof totalEstimatedMinutes === "number"
  );
};

export const generateTaskPlan = async (
  title: string,
  description: string | null,
): Promise<TaskPlan> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: `Genera un plan de acción breve y concreto en español para completar la siguiente tarea. Título: "${title}". Descripción: ${
        description ?? "sin descripción"
      }.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.STRING },
                  estimatedMinutes: { type: Type.NUMBER },
                },
                required: ["step", "estimatedMinutes"],
              },
            },
            totalEstimatedMinutes: { type: Type.NUMBER },
          },
          required: ["steps", "totalEstimatedMinutes"],
        },
      },
    });

    const parsed: unknown = JSON.parse(response.text ?? "");

    if (!isTaskPlan(parsed)) {
      throw new Error("Estructura de respuesta de IA inválida");
    }

    return parsed;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      502,
      "AI_PLAN_FAILED",
      "No se pudo generar el plan con IA",
    );
  }
};
