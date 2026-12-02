# Arquitectura técnica

Aplicación estática con módulos ES, sin backend. index.html carga estilos y módulos de inicio; src/js/main.js y core/kernel.js coordinan el escritorio. core/window-manager.js administra las ventanas. apps/ contiene las aplicaciones; components/ contiene controles de escritorio; services/ contiene archivos virtuales, diálogos, audio, energía, viewport, ciclo de vida e integración PWA. assets/ contiene iconos y fondos.

Flujo: interfaz → gestor de ventanas → módulo de aplicación → servicios locales. Los documentos virtuales y preferencias se almacenan en el navegador; Cache Storage conserva recursos de la aplicación. manifest.json define identidad y ámbito; service-worker.js administra recursos offline. Las rutas deben permanecer relativas al directorio de publicación.

Las aplicaciones comparten el origen del sitio. No se implementa aislamiento de procesos ni autenticación multiusuario. La arquitectura es una simulación de escritorio, no un núcleo de sistema operativo.
