# Despliegue

1. Ejecutar auditoría estática y completar TEST_PLAN.md.
2. Revisar git status, archivos preparados y ausencia de secretos. Confirmar licencia y derechos sobre recursos.
3. Confirmar rama main y URL remota. Realizar primer commit y push sin forzar.
4. En GitHub, configurar Settings > Pages > Deploy from a branch > main > / (root), si se adopta despliegue desde rama. Revisar workflows existentes antes de elegir este método.
5. Verificar la URL publicada, HTTPS, manifiesto, Service Worker, instalación y modo offline.

Al modificar recursos, regenerar el inventario y versión del Service Worker con el instalador G5.2 compatible o un mecanismo equivalente, conservando los módulos posteriores. No borrar LocalStorage para actualizar la caché.
