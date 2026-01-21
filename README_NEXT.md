# Feedback Hub — Next.js Scaffold

Esta carpeta contiene un esqueleto de Next.js (TypeScript) con Prisma + SQLite para persistir proyectos y feedback.

Pasos para probar localmente (macOS / Linux):

1. Instalar dependencias

```bash
cd Feedback
npm install --prefix .
# si usas el archivo nextjs-package.json renómbralo a package.json o instala manualmente
```

2. Generar cliente Prisma y ejecutar migración inicial

```bash
npx prisma generate
npx prisma migrate dev --name init
```

3. Ejecutar en desarrollo

```bash
npm run dev --prefix .
# por defecto Next.js corre en http://localhost:3000
```

Notas y limitaciones:
- Las rutas API almacenan imágenes enviadas como data-URLs en `public/uploads/`.
- Para simplificar, la subida de imágenes desde la UI adjunta la imagen como data-URL cuando se envía un comentario.
- Recomendación: renombrar `nextjs-package.json` a `package.json` antes de `npm install` o copiar su contenido.

Siguiente pasos opcionales que puedo hacer por ti:
- Completar los endpoints REST con validación y autenticación admin (JWT/session).
- Implementar subida con multipart (multer) y subida a S3.
- Containerizar con Docker.
