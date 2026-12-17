# Rendimiento

## Cómo se mide

- Build de producción (`npm run build`), servido localmente con gzip.
- Chromium headless con Playwright, viewport 390 × 844 y CPU ralentizada 4× (`Emulation.setCPUThrottlingRate`) para aproximar un teléfono de gama media.
- Mediana de 3 corridas, cada una en un contexto nuevo (sin caché ni datos guardados).
- "Generar 5.000" usa el botón de datos de prueba (`TaskStore.seedTasks`).
- Memoria: `JSHeapUsedSize` de Chrome DevTools Protocol, después de forzar el recolector de basura.

## Línea base (antes de optimizar)

Medida el 2026-12-17 sobre el commit _feat: add demo data generator_.

| Métrica                                            | Valor                                      |
| -------------------------------------------------- | ------------------------------------------ |
| Bundle inicial (raw)                               | 975.99 kB (`main` 930 kB + `styles` 46 kB) |
| Bundle inicial (transferido, estimado por Angular) | 182.13 kB                                  |
| Bytes descargados en la primera carga              | 242 KB                                     |
| First Contentful Paint                             | 392 ms                                     |
| Generar 5.000 tareas hasta verlas pintadas         | 18.8 s                                     |
| Marcar 1 tarea con 5.000 en pantalla               | 3.3 s                                      |
| Nodos `app-task-item` en el DOM con 5.000 tareas   | 5.000                                      |
| Nodos totales del DOM con 5.000 tareas             | 45.060                                     |
| Heap de JavaScript con 5.000 tareas                | 120.9 MB                                   |

Budget de `angular.json`: warning 500 kB / error 1 MB. El build ya emite el warning.

### Causas

1. **Bundle inicial**: los componentes se importan desde `@ionic/angular`, que arrastra todo Ionic a `main` aunque las pantallas sean lazy (`tasks-page` pesa 8 kB y `categories-page` 3 kB).
2. **Muchas tareas**: la lista usa `@for` sin virtualizar, así que se crea un componente (y casi una decena de nodos de DOM) por tarea. Cualquier cambio vuelve a recorrer 5.000 filas.

## Después

(se completa al terminar la optimización)
