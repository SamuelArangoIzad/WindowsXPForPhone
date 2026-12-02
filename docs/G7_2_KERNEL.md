# Kernel 2.0 — G7.2

## Arquitectura

- kernel.js: coordinacion general.
- kernel-runtime.js: estados e inicializacion.
- application-catalog.js: catalogo de aplicaciones.
- application-registry.js: registro de aplicaciones.
- process-manager.js: procesos virtuales y PID.
- event-bus.js: comunicacion Publisher-Subscriber.
- resource-manager.js: inventario de recursos.
- service-registry.js: dependencias de servicios.
- error-manager.js: registro central de incidentes.
- lifecycle.js: ciclo de vida de recursos.
- window-manager.js: gestion de ventanas.

## Aplicaciones administrativas

- Administrador de tareas: taskmgr.exe.
- Diagnostico del sistema: msinfo32.exe.

## Validacion automatizada

- JavaScript de produccion: 38 archivos.
- CSS: 24 archivos.
- Recursos offline: 82.
- Aplicaciones registradas: 13.
- Servicios registrados: 12.
- Pruebas unitarias: 67 aprobadas.
- Pruebas de integracion: 10 aprobadas.
- Total: 77 pruebas aprobadas.
- Cache: 9c6987ff6562bfb3.

## Limitaciones

Los procesos y recursos son virtuales.
No representan consumo real de CPU o RAM.
Los registros de diagnostico permanecen en memoria.
Las pruebas E2E y la aceptacion en dispositivos
fisicos continuan pendientes.

## Despliegue

Desarrollo local en G7_2_KERNEL.
Integracion local prevista en develop.
Publicacion en main al finalizar G7.
