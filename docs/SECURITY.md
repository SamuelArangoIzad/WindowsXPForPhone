# Seguridad y privacidad

- No introducir credenciales, tokens ni datos sensibles en el código público.
- Los archivos virtuales no constituyen almacenamiento cifrado ni una copia de seguridad.
- Eliminar datos del navegador puede borrar documentos y preferencias.
- La terminal no ejecuta comandos del sistema anfitrión.
- Mantener las rutas del Service Worker dentro del ámbito de la aplicación y publicar mediante HTTPS.
- Revisar entradas de usuario, nombres de archivos y renderizado de contenido para prevenir inyección DOM/XSS.
- Revisar liberación de URLs de objetos, eventos y temporizadores al cerrar ventanas.

La auditoría estática reportada no es una auditoría de seguridad completa. No se certifica ausencia de vulnerabilidades. No se han validado todavía todos los flujos en un navegador real.
