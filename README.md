# Carlita Nails — App de cotización y reservas

App de cotización y reservas por WhatsApp para Carlita Nails, construida con React, Vite y TypeScript.

## Correr localmente

**Requisitos:** Node.js

1. Instala las dependencias:
   `npm install`
2. Corre la app:
   `npm run dev`

La app funciona completamente sin configuración adicional (usa imágenes locales y guarda cambios del panel admin en el navegador). Para que las imágenes y videos subidos desde el Panel de Administrador (`/#admin`) se vean para todas las personas que abran el sitio, conecta el Cloudflare Worker incluido — ver [cloudflare-worker/README.md](cloudflare-worker/README.md).

## Panel de Administrador

Accede agregando `#admin` al final de la URL del sitio (por ejemplo `https://tu-sitio.com/#admin`) para gestionar el logo, categorías, servicios, precios, video de bienvenida y redes sociales.

## Desplegar la app

1. Sube este repositorio a GitHub.
2. Conéctalo a [Vercel](https://vercel.com) (o Netlify) para desplegarlo — detecta Vite automáticamente.
3. Si configuraste el Cloudflare Worker, agrega las variables de entorno `VITE_CF_WORKER_URL` y `VITE_CF_UPLOAD_KEY` en la configuración del proyecto de Vercel.
