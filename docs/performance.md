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

### 1. Imports profundos de Ionic

Cada componente y controller se importa desde su propia ruta (`@ionic/angular/ion-button`, `@ionic/angular/modal-controller`, `@ionic/angular/provide`…) en lugar de `@ionic/angular`, el índice que reexporta todo Ionic.

| Métrica                                | Antes     | Después               |
| -------------------------------------- | --------- | --------------------- |
| Bundle inicial (raw)                   | 975.99 kB | **506.37 kB** (−48 %) |
| Bundle inicial (transferido, estimado) | 182.13 kB | **126.87 kB** (−30 %) |
| `tasks-page` (lazy)                    | 8 kB      | 175 kB                |
| `categories-page` (lazy)               | 3 kB      | 44 kB                 |
| Bytes descargados para abrir `/tasks`  | 242 KB    | 238 KB                |
| First Contentful Paint                 | 392 ms    | 408 ms                |

El código de Ionic ahora viaja con la pantalla que lo usa. `main` queda a la mitad, pero `/tasks` necesita su propio chunk al arrancar, así que los bytes de la primera pantalla casi no cambian y el FCP queda igual (en red local). La ganancia real es que `categories-page` y sus componentes ya no están en el camino crítico, y el budget impide volver a cargar todo Ionic en `main`.

Las métricas de la lista (5.000 tareas) no cambian con este paso; se atacan en el siguiente.

### 2. Lista virtualizada con CDK

`cdk-virtual-scroll-viewport` (`@angular/cdk/scrolling`) como `ion-content-scroll-host`, filas de altura fija (64 px, `itemSize="64"`), `trackBy` por id y `templateCacheSize: 40`. Solo existen en el DOM las filas visibles más un buffer; al hacer scroll se reciclan.

| Métrica (5.000 tareas)                     | Antes        | Después            |
| ------------------------------------------ | ------------ | ------------------ |
| Generar 5.000 tareas hasta verlas pintadas | 18.8 s       | **0.40 s** (−98 %) |
| Marcar 1 tarea                             | 3.3 s        | **0.14 s** (−96 %) |
| Saltar al final de la lista (Tarea 5000)   | —            | 76 ms              |
| Nodos `app-task-item` en el DOM            | 5.000        | **26**             |
| Nodos totales del DOM                      | 45.060       | **325**            |
| Heap de JavaScript                         | 120.9 MB     | **6.8 MB** (−94 %) |
| Bundle inicial (raw / transferido)         | 506 / 127 kB | 523 / 131 kB       |
| First Contentful Paint                     | 408 ms       | ~510 ms            |

Costo: el CDK suma unos 27 kB a `tasks-page` y unos 17 kB a `main`, y el FCP sube alrededor de 100 ms en esta medición. A cambio, el tiempo de cualquier interacción deja de depender de la cantidad de tareas.
