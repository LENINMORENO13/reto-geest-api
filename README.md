# reto-geest-api

📝 Borrador 1 del README (Fase 1 y 2)
Decisiones Técnicas y Justificación
Arquitectura de Capas (Clean Architecture):
Se estructuró el proyecto separando claramente Responsabilidades en Rutas, Controladores y Servicios. Esto permite que la lógica de negocio (Servicios) sea agnóstica al protocolo HTTP, facilitando el testing unitario y la escalabilidad del código.

Validación Estricta de Extremo a Extremo con Zod:
Se implementó Zod para validar params, query y body en los controladores. Esto garantiza que cualquier dato malformado sea rechazado (HTTP 400) antes de tocar la lógica de negocio, brindando tipos estáticos inferidos directamente para TypeScript.

Middleware de Idempotencia Estratégico:
Para proteger la API ante problemas de red y reintentos automáticos del cliente, se desarrolló un middleware que evalúa el header Idempotency-Key. Se optó por interceptar dinámicamente la función res.json para cachear tanto el status HTTP como el payload original en PostgreSQL, permitiendo devolver la respuesta exacta sin volver a ejecutar la transacción.

Bloqueo Pesimista (FOR UPDATE) contra Race Conditions:
En el endpoint crítico de completar tareas (completeTask), se utilizó una transacción interactiva de Prisma ($transaction) inyectando una consulta SQL cruda (SELECT ... FOR UPDATE). Esto bloquea temporalmente la fila a nivel de base de datos, evitando inconsistencias si múltiples usuarios intentan cerrar la misma tarea en el mismo milisegundo, previniendo el envío duplicado de notificaciones.

Procesamiento en Segundo Plano y Exponential Backoff:
Para el envío de webhooks externos (notificaciones), se desacopló el proceso del hilo principal de la petición HTTP. El webhook se dispara de forma asíncrona permitiendo responder con un 200 OK inmediato al cliente. Para garantizar la confiabilidad, se implementó un algoritmo de Exponential Backoff que reintenta hasta 3 veces ante errores 5xx o fallos de red, aumentando el tiempo de espera exponencialmente para no saturar el servicio de destino.

Supuestos Realizados ante Ambigüedades
Lógica de Cierre de Tareas: El requerimiento indicaba "Cuando todos los usuarios asignados hayan terminado, la tarea debe cambiar su estado". Se asumió que este proceso debía ser atómico. Por ello, el conteo de usuarios pendientes se realiza estrictamente dentro de la misma transacción de base de datos que registra el voto individual.

Comportamiento de la Idempotencia: Se asumió que un intento duplicado no debía simplemente retornar un error genérico (ej. HTTP 409 Conflict), sino que debía comportarse de manera transparente para el cliente devolviendo exactamente el mismo código de éxito y cuerpo de respuesta que la petición original.

Notificaciones Fallidas: Dado que el sistema externo de notificaciones es simulado o inestable, se asumió necesario registrar individualmente cada intento en la base de datos (NotificationAttempt) para mantener trazabilidad operativa, separando los errores de cliente (4xx - que cancelan los reintentos) de los errores de servidor (5xx - que aplican el backoff).

Funcionalidades Recortadas por Falta de Tiempo
(Nota: Iremos llenando esto al final. Algunos ejemplos comunes que pondremos son: Autenticación con JWT, tests e2e completos para todos los endpoints, y contenedores Docker para la base de datos).




borrador 2: 
# Task Management & Notification API

API RESTful desarrollada en **Node.js, TypeScript, Express, Prisma ORM y PostgreSQL**, enfocada en concurrencia, idempotencia y resiliencia en notificaciones asíncronas.

---

## 1. Decisiones Técnicas y Justificación

* **Arquitectura por Capas (Clean Architecture Lite):** Separación estricta entre Rutas, Controladores y Servicios. Mantiene la lógica de negocio agnóstica al protocolo HTTP, facilitando pruebas unitarias y escalabilidad.
* **Validación Estricta de Extremo a Extremo (Zod):** Validación de `params`, `query` y `body` en la entrada de los controladores. Filtra datos malformados (`HTTP 400`) antes de ejecutar lógica de negocio e infiere tipos de TypeScript en tiempo de compilación.
* **Middleware de Idempotencia Estratégico:** Intercepción dinámica de la función `res.json` para persistir el código HTTP y el payload original en PostgreSQL (`IdempotencyRecord`). Ante reintentos con la misma `Idempotency-Key`, la API devuelve la respuesta en caché sin duplicar transacciones.
* **Bloqueo Pesimista (`FOR UPDATE`) contra Race Conditions:** Uso de `SELECT ... FOR UPDATE` mediante una transacción interactiva (`$transaction`) en Prisma al completar tareas. Evita inconsistencias y disparos duplicados de webhooks si múltiples usuarios completan la misma tarea simultáneamente.
* **Procesamiento en Segundo Plano y Exponential Backoff:** Desacople del envío de webhooks del hilo principal de la petición HTTP (`fire-and-forget`). Ante fallos de red o errores 5xx, aplica un algoritmo de *Exponential Backoff* ($2^{\text{attempt}-1}$ s) hasta un máximo de 3 intentos.

---

## 2. Supuestos Realizados ante Ambigüedades

* **Lógica de Cierre de Tareas:** Se asumió que el cambio a estado `archived` debe ser atómico. El conteo de usuarios pendientes (`pendingCount === 0`) se valida estrictamente dentro de la misma transacción de base de datos.
* **Comportamiento de la Idempotencia:** Se asumió que una petición repetida debe comportarse de forma transparente para el cliente, retornando la respuesta original exacta (cuerpo y código HTTP) en lugar de un error genérico (`409 Conflict`).
* **Trazabilidad de Notificaciones:** Se asumió la necesidad de auditar cada intento individualmente en la tabla `NotificationAttempt` (registrando `taskId`, `attemptNumber`, `httpStatus` y `createdAt`), distinguiendo errores de cliente 4xx (cancelan reintentos) de fallos 5xx o de red (aplican backoff).

---

## 3. Priorización y Funcionalidades Recortadas

* **Cola de Mensajes Distribuida (Redis / BullMQ):** Se optó por un procesamiento asíncrono en memoria para priorizar el cumplimiento funcional y mantener el despliegue local simplificado.
* **Autenticación y Autorización (JWT / RBAC):** Se omitió el flujo de autenticación por tokens Bearer para enfocar la arquitectura en los requerimientos core de resiliencia e idempotencia.
* **Firma Criptográfica de Webhooks (HMAC SHA-256):** No se incluyó la firma del payload enviado al webhook externo.

---

## 4. Ejecución Local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno (.env)
PORT=3000
DATABASE_URL="postgresql://usuario:password@localhost:5432/reto_db?schema=public"
NOTIFY_URL="[https://httpstat.us/500](https://httpstat.us/500)"

# 3. Ejecutar migraciones
npx prisma migrate dev

# 4. Iniciar servidor
npm run dev



## 🚀 Funcionalidad Extra (Mejora con Inteligencia Artificial)

Se implementó un servicio de desglose de tareas y estimación de tiempos utilizando la API oficial `@google/genai` (`gemini-1.5-flash`) con salida estructurada (*Structured Outputs*).

### Endpoint
`GET /tasks/:idTask/ai-plan`

### Variables de entorno requeridas
- `GEMINI_API_KEY`: Clave de acceso a la API de Google Gemini.

### Respuesta de Ejemplo (200 OK)
```json
{
  "taskId": "clx...",
  "title": "Migrar base de datos a producción",
  "plan": {
    "steps": [
      {
        "step": "Generar respaldo completo de la base de datos actual.",
        "estimatedMinutes": 20
      },
      {
        "step": "Ejecutar las migraciones pendientes con Prisma.",
        "estimatedMinutes": 15
      }
    ],
    "totalEstimatedMinutes": 35
  }
}