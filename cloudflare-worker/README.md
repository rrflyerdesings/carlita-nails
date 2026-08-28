# Carlita Nails — Cloudflare Worker de almacenamiento

Este Worker guarda en Cloudflare R2 (almacenamiento de objetos) las imágenes, el video y la configuración que se suban desde el Panel de Administrador de la app, para que sean visibles para cualquier persona que abra el sitio — no solo en el navegador de quien los subió.

## Requisitos

- Una cuenta gratuita de Cloudflare ([cloudflare.com](https://cloudflare.com)).
- Node.js.

## Pasos de configuración

Desde esta carpeta (`cloudflare-worker/`):

1. Instala las dependencias:
   ```
   npm install
   ```

2. Conecta tu cuenta de Cloudflare (abre el navegador para iniciar sesión):
   ```
   npx wrangler login
   ```

3. Crea el bucket de almacenamiento (solo la primera vez):
   ```
   npx wrangler r2 bucket create carlita-nails-assets
   ```

4. Define una clave secreta para proteger las subidas — elige cualquier contraseña larga y aleatoria, y guárdala en un lugar seguro (la necesitarás en el paso 6):
   ```
   npx wrangler secret put UPLOAD_KEY
   ```

5. Despliega el Worker:
   ```
   npx wrangler deploy
   ```
   Al terminar, te mostrará una URL como `https://carlita-nails-assets.tu-usuario.workers.dev` — cópiala.

6. En la raíz del proyecto (no en esta carpeta), crea o edita el archivo `.env` con:
   ```
   VITE_CF_WORKER_URL="https://carlita-nails-assets.tu-usuario.workers.dev"
   VITE_CF_UPLOAD_KEY="la-misma-clave-del-paso-4"
   ```
   Si despliegas la app en Vercel/Netlify, agrega esas mismas dos variables en la configuración del proyecto (no en un archivo, ya que `.env` no se sube al repositorio).

7. Reinicia la app (`npm run dev` o vuelve a desplegar). Los cambios que se hagan desde el Panel de Administrador ahora se guardarán en Cloudflare y serán visibles para todos.

## Cómo funciona

- `POST /upload` — sube un archivo (protegido con la clave `UPLOAD_KEY`).
- `GET /file/<ruta>` — sirve un archivo guardado (público).
- `POST /config` — guarda la configuración completa de la app en JSON (protegido).
- `GET /config` — devuelve la configuración guardada (público).
- `GET /list?folder=logos` — lista los archivos de una carpeta (usado para recuperación automática).
