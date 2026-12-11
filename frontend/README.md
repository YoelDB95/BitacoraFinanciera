# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## URL de la API por entorno

Las URLs se definen en `frontend/.env` y los comandos exponen la correspondiente a Vite como `VITE_API_URL`:

| Comando | Variable en `.env` |
| --- | --- |
| `pnpm run dev` | `VITE_API_URL_DEV` |
| `pnpm run build` | `VITE_API_URL_PROD` |

```dotenv
VITE_API_URL_DEV=http://localhost:3000/api
VITE_API_URL_PROD=https://bitacorafinanciera.onrender.com/api
```

Si la variable correspondiente no está definida en `.env`, el comando falla con un mensaje indicando cuál falta.

## Autenticación

El frontend consume estos endpoints (las rutas ya incluyen el prefijo `/api` de `VITE_API_URL`):

| Acción | Endpoint | Body |
| --- | --- | --- |
| Login | `POST /auth/login` | `{ "email": "...", "password": "..." }` |
| Registro | `POST /auth/register` | `{ "email": "...", "name": "...", "password": "..." }` |

Ambos devuelven la sesión con el mismo formato:

```json
{
  "token": "jwt.aquí",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": "usr_1",
    "email": "usuario@ejemplo.com",
    "name": "Nombre del usuario"
  }
}
```

El registro inicia sesión automáticamente con el token devuelto.

Validaciones del frontend:

- `email`: obligatorio y con formato válido.
- `name`: obligatorio en el registro.
- `password`: obligatoria; en el registro mínimo 6 caracteres.

CORS debe permitir el header `Authorization` además de `Content-Type`.

## Facturación

La vista `/trabajo/facturacion` calcula lo pendiente de facturar con datos reales de la API:

- `GET /companies` para identificar a las empresas y su tipo de ruta.
- `GET /routes?month=YYYY-MM` para obtener las rutas del mes seleccionado.

Cada ruta pendiente se agrupa por empresa junto con su fecha, ciudad, paquetes y monto. Al generar una factura se crea un borrador con esas rutas y desde la lista se puede avanzar el estado a **enviada** y luego a **pagada**.

Mientras el backend no exponga un módulo de facturas, las facturas generadas se guardan en `localStorage` bajo la clave `bitacora.facturacion.v1`. Esto permite probar el flujo completo sin inventar endpoints.
