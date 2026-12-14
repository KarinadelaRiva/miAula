# miAula

Sistema web para administrar aulas, recursos educativos, eventos, carreras, comisiones, materias y reservas institucionales.

El proyecto está dividido en dos aplicaciones:

- **Frontend:** Angular 20
- **Backend:** Spring Boot 4.1.1 y Java 21
- **Base de datos:** MySQL
- **Autenticación:** Spring Security con JWT
- **Documentación de API:** SpringDoc OpenAPI / Swagger
- **Correo:** Spring Mail con SMTP

## Funcionalidades

### Administrador

- Gestión de usuarios y asignación de roles.
- Alta, modificación y desactivación de carreras.
- Gestión de materias y comisiones.
- Gestión de espacios físicos y recursos.
- Administración de eventos y reservas.
- Consulta del calendario y de solicitudes pendientes.
- Aprobación o rechazo de solicitudes de reserva.

### Profesor

- Consulta del calendario de reservas y eventos.
- Solicitud de nuevas reservas.
- Consulta y cancelación de solicitudes propias.
- Consulta de reservas activas y terminadas.
- Solicitud de modificación de reservas vigentes.
- Administración de su perfil y contraseña.

### Usuarios registrados

- Inicio de sesión mediante JWT.
- Consulta de disponibilidad de aulas y recursos.
- Gestión de solicitudes según los permisos asignados.

## Tecnologías

### Frontend

- Angular 20
- TypeScript 5.9
- RxJS 7.8
- Angular Router
- Angular HTTP Interceptor

### Backend

- Spring Boot 4.1.1
- Spring Web
- Spring Data JPA / Hibernate
- Spring Security
- JWT con JJWT 0.13
- Bean Validation
- Lombok
- SpringDoc OpenAPI
- Maven
- MySQL Connector/J

## Estructura del proyecto

```text
miAula/
├── front-mi-aula/       # Aplicación Angular
│   ├── public/          # Imágenes y recursos públicos
│   └── src/app/
│       ├── auth/        # Modelos y servicio de autenticación
│       ├── guards/      # Protección de rutas
│       ├── interceptor/ # Inyección del token JWT
│       ├── models/      # Modelos compartidos
│       ├── pages/       # Pantallas de la aplicación
│       └── services/    # Comunicación con la API
└── miAulaAPI/           # API REST con Spring Boot
    └── src/main/java/com/miAula/miAula/
        ├── config/
        ├── controller/
        ├── dtos/
        ├── entities/
        ├── exceptions/
        ├── listeners/
        ├── repository/
        ├── security/
        ├── service/
        └── util/
```

## Requisitos previos

Instalar:

- Java 21
- Maven no es necesario si se usa el wrapper incluido
- Node.js 20.19 o superior dentro de una de las líneas compatibles: 20.19+, 22.12+ o 24+
- npm
- MySQL 8 o compatible

Opcional:

- Angular CLI: `npm install -g @angular/cli`

## Configuración inicial

### 1. Crear la base de datos

Desde MySQL ejecutá:

```sql
CREATE DATABASE mi_aula CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configurar el backend

La configuración principal se encuentra en:

```text
miAulaAPI/src/main/resources/application.properties
```

Por defecto utiliza:

```properties
spring.application.name=miAula

spring.datasource.url=jdbc:mysql://localhost:3306/mi_aula
spring.datasource.username=${MIAULA_DB_USERNAME}
spring.datasource.password=${MIAULA_DB_PASSWORD}

spring.jpa.generate-ddl=true
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.default_batch_fetch_size=20

jwt.secret=${MIAULA_JWT_SECRET}

spring.mail.properties.mail.smtp.auth=true
spring.mail.properties.mail.smtp.starttls.enable=true
spring.mail.properties.mail.smtp.starttls.required=true
spring.mail.host=smtp.gmail.com
spring.mail.port=587
spring.mail.username=${MIAULA_MAIL_USERNAME:}
spring.mail.password=${MIAULA_MAIL_PASSWORD:}
spring.mail.properties.mail.smtp.connectiontimeout=5000
spring.mail.properties.mail.smtp.timeout=5000
spring.mail.properties.mail.smtp.writetimeout=5000
```

En PowerShell podés configurar las credenciales antes de iniciar el backend:

```powershell
$env:MIAULA_DB_USERNAME="<usuario_de_MySQL>"
$env:MIAULA_DB_PASSWORD="<contraseña_de_MySQL>"
$env:MIAULA_ADMIN_EMAIL="admin@ejemplo.com"
$env:MIAULA_ADMIN_PASSWORD="una_contraseña_segura"
$env:MIAULA_MAIL_USERNAME="<usuario_smtp_opcional>"
$env:MIAULA_MAIL_PASSWORD="<contraseña_o_clave_smtp_opcional>"
```

`MIAULA_JWT_SECRET` no tiene un valor predeterminado y es obligatoria. Podés generar una clave aleatoria de 32 bytes en PowerShell:

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:MIAULA_JWT_SECRET=[Convert]::ToBase64String($bytes)
```

Las variables configuradas de esta manera quedan disponibles únicamente en la terminal actual. Para el entorno de producción, almacená los secretos mediante el gestor de variables o secretos del sistema de despliegue.

Hibernate está configurado con `spring.jpa.hibernate.ddl-auto=update`, por lo que puede crear o actualizar las tablas a partir de las entidades al iniciar la aplicación.

Al iniciar por primera vez, `StartupSeeder` crea los roles predeterminados administrador y profesor. Si todavía no existe un usuario administrador, crea uno usando `MIAULA_ADMIN_EMAIL` y `MIAULA_ADMIN_PASSWORD`. Si falta alguna de estas variables y es necesario crear el administrador, el arranque falla con el mensaje "No se puede crear el administrador, falta definir las variables de entorno". Configurá ambas antes de iniciar la aplicación.

También se crea, si no existe, el usuario profesor de desarrollo `profe@gmail.com` con contraseña `profe`. Estas credenciales son predeterminadas y deben cambiarse antes de desplegar el proyecto.

`MIAULA_MAIL_USERNAME` y `MIAULA_MAIL_PASSWORD` permiten activar el envío de notificaciones por correo mediante Gmail SMTP. Son opcionales: si no se configuran, el sistema puede iniciar normalmente y registrar un error si se intenta enviar un correo.

### 3. Instalar las dependencias del frontend

Desde la raíz del repositorio:

```powershell
cd front-mi-aula
npm install
```

## Ejecutar el proyecto

### Iniciar el backend

Desde la raíz del repositorio:

```powershell
cd miAulaAPI
.\mvnw.cmd spring-boot:run
```

La API quedará disponible en:

```text
http://localhost:8080
```

La documentación interactiva de Swagger estará disponible en:

```text
http://localhost:8080/swagger-ui.html
```

La especificación OpenAPI se puede consultar en `/v3/api-docs` (JSON) o `/v3/api-docs.yaml` (YAML).
Para probar operaciones protegidas, iniciá sesión con `POST /auth/login`, copiá el JWT de la respuesta
y usá **Authorize** en Swagger UI. Ingresá el token sin el prefijo `Bearer`; Swagger lo agrega al enviar
las solicitudes.

### Iniciar el frontend

En otra terminal, desde la raíz del repositorio:

```powershell
cd front-mi-aula
npm start
```

La interfaz estará disponible en:

```text
http://localhost:4200
```

El frontend utiliza `http://localhost:8080` como URL base de la API y admite solicitudes desde `http://localhost:4200`.

## Autenticación

El login inicial se realiza mediante:

```http
POST /auth/login
Content-Type: application/json

{
  "email": "<MIAULA_ADMIN_EMAIL>",
  "password": "<MIAULA_ADMIN_PASSWORD>"
}
```

La respuesta contiene un token JWT. Las solicitudes autenticadas deben enviarlo en el encabezado:

```http
Authorization: Bearer <token>
```

El interceptor del frontend agrega automáticamente el token a las solicitudes después del inicio de sesión.

## Recursos principales de la API

| Recurso | Ruta base |
| --- | --- |
| Autenticación | `/auth` |
| Usuarios | `/usuarios` |
| Roles | `/roles` |
| Permisos | `/usuarios/me/permisos` |
| Carreras | `/carreras` |
| Materias | `/materias` |
| Comisiones | `/comisiones` |
| Espacios | `/espacios` |
| Recursos | `/recursos` |
| Reservas | `/reservas` |
| Solicitudes | `/solicitudes` |
| Eventos | `/eventos` |
| Notificaciones | `/notificaciones` |

## Pruebas

### Backend

```powershell
cd miAulaAPI
.\mvnw.cmd test
```

### Frontend

```powershell
cd front-mi-aula
npm test
```

### Build de producción del frontend

```powershell
cd front-mi-aula
npm run build
```

Los archivos compilados se generan en `front-mi-aula/dist/front-mi-aula/browser/`.

## Seguridad

Antes de desplegar el proyecto:

- Definir el usuario y la contraseña de MySQL mediante variables de entorno, sin escribirlos directamente en el código.
- Configurar una clave JWT propia y segura mediante `MIAULA_JWT_SECRET`. Nunca utilizar una clave compartida ni confirmar secretos en el repositorio.
- Cambiar las credenciales del administrador y del usuario profesor predeterminado.
- Usar credenciales SMTP dedicadas o una contraseña de aplicación; no almacenar secretos en el repositorio.
- Restringir los orígenes CORS a los dominios reales del frontend.
- Configurar HTTPS y un entorno de MySQL seguro.

## Licencia

Este proyecto se distribuye bajo la licencia Apache 2.0. Consultá el archivo [LICENSE](LICENSE) para conocer los términos completos.
