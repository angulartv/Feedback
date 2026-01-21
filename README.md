# Feedback Hub

Versión mínima del sitio de feedback basado en el mockup. Es una app estática que guarda datos en `localStorage` del navegador.

Archivos:
- `index.html` — Interfaz principal
- `styles.css` — Estilos
- `app.js` — Lógica frontend (subir imagen, fijar pins, comentarios)

Cómo usar:
1. Abrir `index.html` en un navegador moderno (no requiere servidor).
2. En el panel lateral seleccionar o crear proyecto (el botón "Agregar proyecto" pide clave de administrador `admin`).
3. Subir una captura con "Subir captura" o arrastrar la imagen al área.
4. Hacer click sobre la imagen para crear un pin y añadir comentario visual.
5. También puedes añadir comentarios desde el formulario a la derecha.
6. Exportar el JSON del proyecto con "Exportar JSON".

Notas:
- Esta es una versión local sin servidor; para producción se debe implementar un backend para persitir datos y manejar autenticación.
- La clave admin en este demo es `admin`. Cambiarla o integrar autenticación real en producción.

Si quieres, puedo:
- Añadir un pequeño backend (Node + Express) para persistencia en archivo/DB.
- Implementar subida de archivos a S3 y endpoints REST.
