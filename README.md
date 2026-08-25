Claro. Te lo dejo ordenado, corregido y con Markdown válido, listo para copiar como README.md:

# 🚀 Geest Challenge - Task Management API

API RESTful desarrollada en **Node.js, TypeScript, Express, Prisma ORM y PostgreSQL**. La arquitectura está enfocada en resolver problemas de **concurrencia, idempotencia y resiliencia en notificaciones**.

---

## 🌐 1. Despliegue en Producción

- **URL Base de la API:** `https://reto-geest-api.onrender.com`
- **Health Check:** `https://reto-geest-api.onrender.com/`
- **Estado:** Activo y disponible para la ventana de evaluación de 7 días.

### Justificación de Infraestructura

Se eligió **Render** para alojar el servidor Node.js y **Supabase** para la base de datos PostgreSQL.

Esta combinación permite mantener la base de datos administrada de forma independiente, aprovechar el *connection pooling* para manejar conexiones concurrentes y automatizar el despliegue mediante GitHub.

---

## 🛠️ 2. Ejecución Local

### Prerrequisitos

- Node.js v20+
- Docker
- Docker Compose

### Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
```

Configura el archivo `.env` con las variables necesarias:

```env
PORT=3000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/reto_db?schema=public"
NOTIFY_URL="https://webhook.site/tu-url-de-prueba"
GEMINI_API_KEY="tu_api_key_aqui"
```

Luego:

```bash
# 3. Levantar PostgreSQL con Docker
docker-compose up -d

# 4. Ejecutar las migraciones de Prisma
npx prisma migrate dev

# 5. Iniciar el servidor en modo desarrollo
npm run dev
```

---

## 🧪 3. Testing Automatizado

Se implementó una suite de pruebas de integración utilizando **Vitest** y **Supertest**.

Las pruebas validan los contratos de la API, los principales flujos de negocio y los mecanismos de idempotencia y concurrencia utilizando la base de datos real.

Para ejecutar los tests:

```bash
npm test
```

Las pruebas limpian su propio estado de forma aislada mediante los hooks `beforeAll` y `afterAll`.

---

## 📌 4. Resumen de Endpoints

| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/users` | Registra un usuario. |
| `GET` | `/users` | Lista usuarios con sus tareas pendientes. |
| `GET` | `/users/:idUser/tasks` | Lista las tareas asignadas a un usuario. |
| `POST` | `/tasks` | Crea una tarea. |
| `GET` | `/tasks` | Lista tareas y permite filtrar por estado. |
| `GET` | `/tasks/:idTask` | Retorna el detalle completo de una tarea. |
| `POST` | `/tasks/:idTask/assign` | Asigna usuarios a una tarea. |
| `POST` | `/tasks/:idTask/complete` | Marca la parte del usuario como completada. |
| `GET` | `/tasks/:idTask/notifications` | Consulta los intentos de notificación. |
| `GET` | `/tasks/:idTask/ai-plan` | Genera un plan de acción utilizando IA. |

---

##  5. Funcionalidad Extra: Asistente de Productividad con IA

### Endpoint

```http
GET /tasks/:idTask/ai-plan
```

Este endpoint utiliza el SDK oficial `@google/genai` para analizar el título y la descripción de una tarea y generar un plan de acción estructurado en JSON.

### ¿Qué problema resuelve?

Ayuda a Project Managers y desarrolladores a dividir tareas complejas en pasos más pequeños y estimar su nivel de esfuerzo automáticamente.

### ¿Por qué es necesaria?

La planificación y descomposición manual de requerimientos puede convertirse en un cuello de botella. Esta funcionalidad permite acelerar el inicio de la ejecución de una tarea.

### ¿Por qué se eligió esta mejora?

Se implementó como un endpoint independiente para no modificar el comportamiento de los endpoints principales requeridos por el reto.

Además, se utilizan respuestas estructuradas de Gemini para mantener un formato JSON consistente y fácil de procesar.

---

##  6. Decisiones Técnicas y Arquitectura

### Validación estricta con Zod

Se validan `params`, `query` y `body` mediante esquemas de **Zod**.

Los errores de validación utilizan el formato requerido por el reto:

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Detalle de la validación"
  }
}
```

### Idempotencia

Todos los endpoints `POST` soportan la cabecera:

```http
Idempotency-Key: <unique-key>
```

La clave, el hash del cuerpo y la respuesta generada se almacenan en PostgreSQL.

Si una petición llega nuevamente con la misma clave y el mismo cuerpo, se devuelve la respuesta original sin ejecutar nuevamente la operación.

Esto permite manejar solicitudes duplicadas y solicitudes concurrentes.

### Control de concurrencia

El endpoint:

```http
POST /tasks/:idTask/complete
```

utiliza una transacción interactiva con bloqueo pesimista mediante `FOR UPDATE`.

Esto evita condiciones de carrera cuando varios usuarios completan una tarea simultáneamente.

Si el usuario actual es el último en completar su parte, la tarea pasa a `archived` y se genera la notificación exactamente una vez.

### Resiliencia en notificaciones

Cuando una tarea es archivada, el sistema realiza un `POST` al `NOTIFY_URL`.

Si el servidor externo devuelve un error `5xx` o ocurre un fallo de red, se realizan hasta **3 intentos** utilizando esperas crecientes (*exponential backoff*).

Cada intento registra:

- Número de intento.
- Timestamp.
- Código HTTP obtenido, cuando existe.

Los registros pueden consultarse mediante:

```http
GET /tasks/:idTask/notifications
```

---

##  7. Supuestos ante Ambigüedades

### Cierre de tareas

Se asumió que el cambio de estado de `open` a `archived` debe realizarse de forma atómica dentro de la misma transacción que registra la finalización del último usuario.

### Respuesta de Idempotencia

Las peticiones repetidas con la misma `Idempotency-Key` devuelven la respuesta almacenada originalmente en lugar de responder con `409 Conflict`.

### Reintentos de notificación

Se registran todos los intentos.

Los errores `5xx` y los fallos de conexión generan reintentos, mientras que los errores `4xx` detienen el proceso de reintento.

---

##  8. Funcionalidades Recortadas por Alcance

Para mantener el foco en los requisitos principales del reto, se decidió no implementar:

- **Autenticación JWT / OAuth2:** no forma parte de los requisitos solicitados y se priorizó la resiliencia de la API.
- **Firma criptográfica de Webhooks (HMAC SHA-256):** se omitió para centrar el alcance en la resiliencia y el registro de reintentos.

Estas funcionalidades podrían incorporarse posteriormente en una versión orientada a producción a mayor escala.

---

## 📊 9. Estructura de Datos (UML)

El diagrama de la base de datos se encuentra en la raíz del repositorio:

```text
uml.png
```

### Modelo de datos

```mermaid
erDiagram
    User ||--o{ TaskAssignment : "asignado en"
    Task ||--o{ TaskAssignment : "contiene"
    Task ||--o{ NotificationAttempt : "genera"

    User {
        Int id PK
        String name
        String lastName
        String email UK
        DateTime createdAt
    }

    Task {
        Int id PK
        String title
        String description
        String status "open | archived"
        DateTime createdAt
        DateTime archivedAt
    }

    TaskAssignment {
        Int id PK
        Int taskId FK
        Int userId FK
        Boolean completed
        DateTime completedAt
    }

    NotificationAttempt {
        Int id PK
        Int taskId FK
        Int attemptNumber
        Int status
        DateTime timestamp
    }

    IdempotencyRecord {
        Int id PK
        String key UK
        String requestBodyHash
        String requestPath
        Int statusCode
        Json responseBody
        DateTime createdAt
    }
```

---

##  10. Tecnologías Utilizadas

- Node.js
- TypeScript
- Express
- Prisma ORM
- PostgreSQL
- Zod
- Vitest
- Supertest
- Docker
- Google Gemini
- Render
- Supabase

---

## 🌐 API en Producción

La API se encuentra disponible públicamente en:

**https://reto-geest-api.onrender.com**

### Health Check

**https://reto-geest-api.onrender.com/**

La aplicación estará disponible durante la ventana de evaluación correspondiente al reto.