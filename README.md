# AeroInventario

Aplicación web en español para registrar instrumentos aeronáuticos y asociar cada equipo con una persona, sus números de parte y serie, y una fotografía.

## Tecnologías

- Next.js App Router
- Neon PostgreSQL, conectado desde la integración de Neon en Vercel
- Vercel Blob para fotografías

## Preparar el proyecto localmente

1. Instalá Node.js 20.19 o posterior.
2. Instalá dependencias con `npm install`.
3. En Vercel, creá o conectá una base Neon y un almacén Vercel Blob al proyecto.
4. Copiá las variables de entorno de las integraciones al entorno local. Se requieren:
   - `DATABASE_URL`: URL de conexión de Neon.
   - `BLOB_READ_WRITE_TOKEN`: token de lectura y escritura de Vercel Blob.
5. Ejecutá el contenido de [`db/schema.sql`](./db/schema.sql) en el SQL Editor de Neon.
6. Iniciá la aplicación con `npm run dev`.

Podés guardar las variables localmente en `.env.local` (ese archivo está excluido de Git). Sin ambas integraciones configuradas, la interfaz carga, pero las operaciones del inventario y las fotografías no estarán disponibles.

## Desplegar en Vercel

Importá el repositorio en Vercel, agregá las integraciones de Neon y Vercel Blob al proyecto y desplegá. [`vercel.json`](./vercel.json) configura explícitamente el framework Next.js, el comando de compilación y el directorio `.next` para evitar que Vercel trate la aplicación como un sitio estático y busque `public/`.

Si el proyecto ya existe en Vercel, en **Settings → Build and Deployment** seleccioná **Next.js** como Framework Preset y eliminá cualquier anulación del Output Directory que diga `public` (o establecela en `.next`). Después volvé a desplegar. Ejecutá `db/schema.sql` una sola vez en la base de datos asociada antes de usar el inventario. La integración de Neon proporciona `DATABASE_URL`; Vercel Blob proporciona `BLOB_READ_WRITE_TOKEN`.

Las imágenes aceptadas son JPG, PNG y WebP, con un tamaño máximo de 5 MB. Se guardan en Vercel Blob y en PostgreSQL se almacena su URL.

> **Acceso:** esta versión no incluye inicio de sesión. Protegé el despliegue con Vercel Deployment Protection o agregá autenticación antes de publicar datos internos en una URL accesible públicamente.
