# G7.3.2 — Modelo de almacenamiento VFS 2.0

Estado: diseño propuesto para implementación técnica posterior; no activa IndexedDB.
Base: G7.2 (0c8a460), auditoría G7.3.1. Origen: windowsxpforphone.fs.v1.

## Esquema físico propuesto
Base `windowsxpforphone-vfs`, versión IndexedDB 1. Todos los stores sin autoIncrement.

| Store | keyPath | Índices |
|---|---|---|
| nodes | id | byParent: parent; byParentName: [parent, nameKey] único; byTrash: trashState |
| contents | nodeId | Ninguno |
| metadata | key | Ninguno |
| journal | id | byCreatedAt: createdAt |

`byParentName` es disperso: omitir nameKey para nodos directamente eliminados y raíz. Nunca usar null como clave de índice. trashState es string (active, deleted), no booleano. Índices restantes no únicos. Raíz explícita id=root, parent=null, type=folder; no se incluye en list(root). La raíz no tiene contenido ni nombre indexado.

## Diccionario lógico

### nodes
- id: string no vacío, estable, único; root reservado.
- parent: string de ID de carpeta existente; null exclusivamente para root.
- name: string, 1–100 caracteres tras trim; rechazar . y .., caracteres prohibidos por el VFS actual.
- nameKey: name.toLowerCase() para activos no raíz; ausente para eliminados directamente. Mantener compatibilidad con comparación actual, sin normalización Unicode adicional en esta versión.
- type: file | folder.
- trashState: active | deleted; indica eliminación directa, no heredada.
- deletedAt: ISO UTC o ausente; requerido para eliminación directa nueva, legado sin fecha debe tratarse explícitamente sin inventar fechas.
- createdAt, updatedAt: ISO UTC o null si desconocidos en legado.
- revision: entero positivo, incrementado en modificaciones; control optimista.

### contents
- nodeId: PK y referencia a nodes.id de tipo file.
- blob: Blob, incluido texto UTF-8 codificado como Blob.
- mimeType: string; text/plain;charset=utf-8 para texto legado.
- size: entero no negativo, igual a blob.size.
- Cada archivo tiene exactamente un contenido, incluso vacío; carpetas ninguno.

### metadata
- key: string; value: valor estructurado.
- Claves previstas: schemaVersion, migrationState, volumeRevision.
- schemaVersion lógico separado de versión física IndexedDB.
- volumeRevision incrementa en cada transacción mutadora; evita escrituras con snapshots obsoletos.

### journal
- id: string; createdAt: ISO UTC; operation: string; status: string; counts: objeto de contadores; sourceDigest: SHA-256 opcional.
- Solo metadatos de migración, sin documentos ni credenciales. Retención acotada a definir.

## Relaciones y reglas
root 1:N nodes; carpeta 1:N hijos; archivo 1:1 contents. IndexedDB no ofrece claves foráneas: validar referencias, ciclos, tipos y contenido en capa VFS antes de confirmar. Los nombres activos son únicos por carpeta sin distinguir mayúsculas. Descendientes de carpeta eliminada quedan ocultos por ascendencia, conservan su estado directo y nombre; no se pueden modificar mientras estén ocultos. Restaurar requiere destino activo sin colisión ni ciclos; si padre no disponible, ofrecer raíz explícitamente. Purga elimina subárbol y contenidos atómicamente. No modificar raíz. Copia genera nuevos IDs para todos los elementos; movimiento conserva IDs.

## Transacciones y concurrencia
Crear, guardar, mover, copiar, renombrar, eliminar, restaurar y purgar deben confirmar cambios relacionados en una única transacción readwrite. Validar jerarquía y revisiones dentro de esa transacción; notificar únicamente después de oncomplete, no tras éxito de solicitud individual. En abort/error conservar estado anterior. No esperar operaciones externas dentro de transacciones activas. Usar BroadcastChannel como aviso opcional de invalidación, nunca como bloqueo ni garantía de consistencia. Cerrar conexiones en versionchange; tratar blocked sin borrar la base.

## Migración y recuperación
1. Leer clave antigua sin escribir; distinguir ausencia, JSON inválido y arreglo vacío válido.
2. Validar IDs, padres, tipos, nombres, colisiones, ciclos y campos; detener ante anomalías, preservar el original y ofrecer exportación manual. No reemplazar por seed ante corrupción.
3. Mapear raíz explícita, conservar IDs, relaciones, texto y estado de papelera. No inventar fechas históricas; para archivos sin text usar vacío solo si campo ausente; tipo incorrecto bloquea.
4. Calcular digest del origen fuera de la transacción. Importar nodos, contenidos y marcador de migración de manera atómica; verificar lectura, conteos, relaciones y equivalencia de contenidos antes de activar el nuevo adaptador.
5. Evitar activación si origen cambia durante migración; coordinar pestañas antiguas y exigir cierre de clientes legados antes del corte. No existe transacción atómica entre localStorage e IndexedDB.
6. Conservar clave antigua como respaldo, no mantener doble escritura. Reintentos idempotentes; no sobrescribir destino ya activo. Un rollback tras nuevas escrituras exige exportar datos nuevos, no volver silenciosamente al origen obsoleto.

## Integración y aceptación
API futura asíncrona; adaptar Explorador, Bloc de notas, Terminal, menú Inicio y menú contextual. Barrera de arranque antes de habilitar operaciones de archivos, sin romper servicios síncronos existentes. Paint y binarios se incorporan en revisiones posteriores. Pruebas: apertura y upgrades, índices, transacciones abortadas, cuotas, origen corrupto, migración repetida, colisiones, ciclos, concurrencia, papelera, Unicode, binarios y E2E en navegador. No cambiar cache ni producción en esta revisión.
