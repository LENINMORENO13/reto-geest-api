🚀 Geest Challenge - Task Management API

API RESTful desarrollada en Node.js, TypeScript, Express, Prisma ORM y PostgreSQL. Enfocada en resolver concurrencia, idempotencia y resiliencia en notificaciones.

🌐 1. Despliegue en Producción

URL de la API / Health Check: https://reto-geest-api.onrender.com

Justificación: Se eligió Render (Node.js) y Supabase (PostgreSQL) para separar la base de datos de la capa de cómputo, aprovechando el connection pooling y CI/CD nativo, garantizando disponibilidad por 7 días.

🛠️ 2. Ejecución Local y Testing

```bash
# 1. Instalar dependencias y configurar variables
npm install
cp .env.example .env

# 2. Levantar DB, migrar y correr servidor
docker-compose up -d
npx prisma migrate dev
npm run dev

# 3. Ejecutar suite de pruebas de integración (Vitest + Supertest)
npm test
```

✨ 3. Funcionalidad Extra: Asistente IA (Productividad)

Se implementó GET /tasks/:idTask/ai-plan usando el SDK @google/genai.

Problema que resuelve: Automatiza la estimación de tiempos y el desglose de tareas complejas en pasos pequeños.
Decisión técnica: Se creó como un endpoint de lectura independiente, utilizando Structured Outputs de JSON, para no interferir con el flujo estándar de tareas. Esto permite acelerar el inicio operativo sin riesgo de romper el core de la aplicación.

🏗️ 4. Decisiones Técnicas y Arquitectura

Validación estricta (Zod)

Filtra datos malformados (HTTP 400) antes de acceder a la lógica de negocio, asegurando el formato de error exigido:

{
  "error": {
    "code": "...",
    "message": "..."
  }
}

Idempotencia en POST

La Idempotency-Key, el hash del body y el código HTTP se almacenan en la base de datos.

Las peticiones repetidas devuelven la respuesta original exacta, evitando:

Duplicar transacciones.
Responder 409 Conflict innecesariamente.
Concurrencia — Bloqueo Pesimista

Al completar tareas, se utiliza una transacción interactiva con:

SELECT ... FOR UPDATE


Si varios usuarios terminan simultáneamente, el bloqueo a nivel de BD garantiza que el estado archived y la notificación ocurran exactamente una vez.

Resiliencia — Exponential Backoff

El envío al NOTIFY_URL se procesa de forma asíncrona.

Ante errores 5xx o de red, se realizan hasta 3 reintentos con esperas crecientes.

Cada intento queda auditado y puede consultarse mediante:

GET /tasks/:idTask/notifications

🤔 5. Supuestos y Recortes de Alcance

Supuestos
Estado archived: El paso a archived debe ser atómico dentro de la misma transacción del último usuario.
Errores 4xx: Los errores 4xx en webhooks cancelan los reintentos.
Errores 5xx: Los errores 5xx aplican una estrategia de exponential backoff.

Recortes
Autenticación: Se omitió la autenticación mediante JWT/OAuth2.
Seguridad de webhooks: Se omitieron las firmas HMAC SHA-256 para webhooks.

Estas funcionalidades se dejaron fuera con el fin de priorizar estrictamente la resiliencia e idempotencia dentro del tiempo disponible.

📊 6. Estructura de Datos

El diagrama entidad-relación detallado, incluyendo tipos y llaves, se encuentra en el archivo uml.png, ubicado en la raíz del repositorio.