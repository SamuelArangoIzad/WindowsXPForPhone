# G7.3.1 — Auditoría del sistema de archivos

Línea base: G7.2, commit reportado 0c8a460, caché 9c6987ff6562bfb3.
ZIP inspeccionado: 129 archivos, 82 recursos offline únicos y presentes.
Suite de referencia: 77 pruebas aprobadas en Node 22.16.0.

## Contrato existente
`src/js/services/filesystem.js` usa la clave `windowsxpforphone.fs.v1`.
Raíz implícita `root`; registros con id, parent, name, type, text opcional,
deleted y deletedAt opcionales. Ocho registros iniciales.
API síncrona: get, list, create, save, rename, transfer, remove, trash,
restore, purge, empty. Cada mutación clona y serializa todo el arreglo,
intenta persistir y emite virtual-fs-change tras una escritura exitosa.

## Consumidores
Explorador, Bloc de notas, Terminal, menú Inicio y menú contextual importan fs.
El kernel escucha virtual-fs-change mediante syncTrashIcon del Explorador.
Paint exporta PNG al navegador; no se incorpora aún al almacenamiento virtual.

## Riesgos y criterios
| ID | Hallazgo | Criterio de mitigación |
|---|---|---|
| FS-01 | Capacidad limitada | Gestionar cuota y errores sin pérdida |
| FS-02 | Serialización completa | Escrituras por registro |
| FS-03 | Seed ante JSON inválido | Preservar origen y bloquear migración inválida |
| FS-04 | Crear y guardar son dos operaciones | Transacción atómica |
| FS-05 | Referencias mutables | Snapshots independientes |
| FS-06 | Solo se comprueba arreglo al cargar | Validar esquema, IDs y jerarquía |
| FS-07 | Pestañas con snapshots independientes | Control de concurrencia |
| FS-08 | Contenido textual | Soporte Blob y MIME |
| FS-09 | restore sin detección de ciclos | Validar ancestros y ciclos |
| FS-10 | Sin backup integral | Exportación y restauración verificadas |
| FS-11 | Sin suite específica de FS | Pruebas de persistencia y migración |
| FS-12 | Arranque síncrono | Barrera de inicialización asíncrona |

## Alcance y restricciones
Migrar exclusivamente la clave de archivos. Conservar perfil, escritorio,
apariencia y sonido. No eliminar el origen durante la migración. Verificar
integridad antes de activar el destino. No considerar un ZIP de código como
respaldo de datos del navegador. Pruebas E2E y datos reales aún pendientes.
Esta revisión es documental; no cambia código de producción ni caché.
