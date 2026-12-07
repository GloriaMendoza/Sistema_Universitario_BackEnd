# Sistema de Matrícula Universitaria (Backend)

API REST desarrollada con Node.js, Express y MongoDB para gestionar el proceso de matrícula universitaria, validando reglas académicas como cupos, horarios, créditos máximos y prerrequisitos.

## Requisitos 

* **Node.js** 
* **MongoDB** 

## Instalación y ejecución

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar variables de entorno:**
   Crear un archivo `.env` en la raíz del proyecto (tomando como base `.env.example`) y definir los siguientes valores:
   ```env
   PORT=3000
   MONGO_URI=mongodb://localhost:27017/matricula
   API_KEY=clave_api_personalizada
   JWT_SECRET=secreto_para_tokens
   JWT_EXPIRES=8h
   CORS_ORIGINS=http://127.0.0.1:5500
   ```

3. **Cargar datos de prueba:**
   Ejecutar el script de inicialización para limpiar la base de datos y generar el período activo (`2027-I`), asignaturas, secciones y usuarios base:
   ```bash
   npm run seed
   ```

4. **Iniciar el servidor:**
   ```bash
   npm start
   ```
   La aplicación quedará disponible en `http://localhost:3000`.

## Usuarios de prueba

El comando `npm run seed` crea las siguientes cuentas para realizar pruebas:

| Rol | Usuario / Cuenta | Contraseña | Descripción |
| :--- | :--- | :--- | :--- |
| **Administrador** | `ADM001` | `Admin123*` | Acceso completo a la gestión académica |
| **Estudiante** | `20241001` | `Estudiante123*` | **Ana:** cuenta con MM-101, IS-110, IS-201 e IS-310 aprobadas |
| **Estudiante** | `20241002` | `Estudiante123*` | **Carlos:** cuenta únicamente con IS-110 aprobada (para validar prerrequisitos) |
| **Estudiante** | `20241003` | `Estudiante123*` | **Sofía:** ocupa el único cupo disponible de `IS-420-1800` |

## Uso de la API

Todas las peticiones requieren el encabezado de seguridad:
* `x-api-key`: `<API_KEY>`

Para rutas privadas (tras iniciar sesión en `POST /api/auth/login`), se debe incluir el token de autenticación:
* `Authorization`: `Bearer <token>`

### Funcionalidades principales

* **Autenticación (`/api/auth`):** Inicio de sesión para estudiantes y administradores, además de consulta y actualización básica de perfil.
* **Catálogos (`/api/...`):** Consulta de centros, carreras, departamentos, períodos, asignaturas y secciones con sus cupos disponibles.
* **Módulo Estudiante (`/api/enrollments`, `/api/waitlist`, `/api/history`):**
  * Matricular y retirar secciones dentro de las fechas establecidas.
  * Validación automática de choques de horario, límite de 18 créditos, prerrequisitos y cupos en tiempo real.
  * Gestión automática de lista de espera cuando una sección alcanza su capacidad máxima.
  * Consulta de historial académico y generación de comprobante.
* **Módulo Administrador (`/api/admin/...`):**
  * Administración de estudiantes, docentes, asignaturas, secciones y períodos académicos.
  * Registro y corrección de calificaciones en el historial académico.
  * Reportes de ocupación de secciones y demanda de asignaturas.

## Estructura del proyecto

```text
BackEnd/
├── config/         # Conexión a MongoDB
├── controllers/    # Lógica de entrada y salida de peticiones
├── middlewares/    # Validación de API Key, JWT y roles
├── models/         # Esquemas de Mongoose
├── routes/         # Definición de endpoints
├── services/       # Reglas de negocio (matrícula, cupos, lista de espera)
├── utils/          # Manejo de errores y validaciones
├── seed.js         # Script de carga de datos iniciales
└── index.js        # Punto de entrada de la aplicación
```
