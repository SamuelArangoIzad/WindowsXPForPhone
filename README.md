# WindowsXPForPhone

Escritorio virtual de estilo Windows 98/XP, desarrollado como aplicación web progresiva (PWA). Proyecto independiente de Microsoft; no es un sistema operativo ni un emulador binario.

**Versión:** 1.0.0-beta.1 — candidata a publicación; pruebas funcionales pendientes.

## Aplicaciones

Explorador y papelera virtuales, Bloc de notas, Calculadora, Paint, terminal de comandos virtuales, Panel de control, Buscaminas, Solitario, reproductor multimedia, calendario y controles de sonido y energía.

## Ejecutar localmente

Requisitos de desarrollo: Python 3, Node.js (comprobación sintáctica) y Git. El navegador ejecuta HTML, CSS y JavaScript sin instalación de dependencias.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abrir http://127.0.0.1:8000/.

## Instalación móvil

Una vez publicado mediante HTTPS, abrir la aplicación en un navegador compatible. En Android, utilizar Inicio > Instalar aplicación o el menú del navegador. En iOS, utilizar Safari > Compartir > Añadir a pantalla de inicio. Abrir desde el icono instalado. La pantalla completa depende de las capacidades del dispositivo.

## Publicación

URL prevista (aún no verificada): https://samuelarangoizad.github.io/WindowsXPForPhone/

El repositorio está preparado para servir archivos estáticos desde la raíz de la rama main. Véase [despliegue](docs/DEPLOYMENT.md).

## Privacidad y limitaciones

Los documentos virtuales y las preferencias se conservan localmente en el navegador. No hay sincronización remota ni garantía de persistencia si se eliminan los datos del sitio. Exportar documentos importantes. La terminal y el apagado son simulados. Los archivos multimedia seleccionados se reproducen localmente; la compatibilidad depende del navegador. El modo offline requiere una primera carga satisfactoria y un Service Worker activo.

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Requisitos](docs/REQUIREMENTS.md)
- [Diseño](docs/DESIGN.md)
- [Seguridad](docs/SECURITY.md)
- [Manual de usuario](docs/USER_GUIDE.md)
- [Despliegue](docs/DEPLOYMENT.md)
- [Plan de pruebas](docs/TEST_PLAN.md)
- [Historial de cambios](CHANGELOG.md)

## Licencia

Pendiente de decisión del titular del proyecto. No se concede una licencia de código abierto mediante este documento. Las marcas de terceros pertenecen a sus titulares.
