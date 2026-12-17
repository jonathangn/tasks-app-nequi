# Tasks · APP · Nequi

Aplicación de tareas (To-Do) construida con **Ionic 9 + Angular 22** como solución a la prueba técnica de Desarrollador Front-end Senior de Nequi.

> Estado: **categorías y rendimiento** — tareas con categorías, filtros con contadores, asignación de categoría, acciones por tarea (renombrar, cambiar categoría y eliminar), gestión de categorías con persistencia local y lista virtualizada probada con 5.000 tareas. Pendiente: feature flag con Firebase Remote Config y builds Cordova (Android/iOS).

## Stack

| Área            | Tecnología                                                 |
| --------------- | ---------------------------------------------------------- |
| UI              | Ionic 9 (standalone)                                       |
| Framework       | Angular 22 (standalone, signals, zoneless, OnPush)         |
| Persistencia    | IndexedDB vía `idb-keyval`, con respaldo en `localStorage` |
| Lista           | Scroll virtual con `@angular/cdk`                          |
| Tests unitarios | Vitest (`ng test`)                                         |
| Tests E2E       | Playwright                                                 |

## Requisitos

- Node.js 22.22.3+ o 24.15+ (lo que exige Angular 22)
- npm 11

## Puesta en marcha

```bash
npm install
npm start            # ng serve → http://localhost:4200
```

Para probar con volumen, el botón ⚡ de la pantalla de tareas genera 5.000 tareas de ejemplo.

## Scripts

| Comando                     | Qué hace                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------ |
| `npm start`                 | Servidor de desarrollo con recarga en caliente                                       |
| `npm run build`             | Build de producción en `www/` (lista para Cordova)                                   |
| `npm test`                  | Tests unitarios con Vitest                                                           |
| `npm run e2e`               | Flujo completo en navegador con Playwright (levanta `ng serve` si no está corriendo) |
| `SCREENSHOTS=1 npm run e2e` | Guarda capturas en `docs/screenshots/<fecha_hora>/`                                  |

La primera vez que uses Playwright instala el navegador con `npx playwright install chromium`.

## Estructura

```
src/app/
├── core/
│   ├── models.ts            # Task, Category, filtros y generación de ids
│   ├── storage-service.ts   # Adaptador IndexedDB → localStorage
│   └── task-store.ts        # Estado con signals, computed y guardado con debounce
└── features/
    ├── tasks/
    │   ├── tasks.page.*              # Tareas, chips de filtro y alta con categoría
    │   └── task-item.component.*     # Fila: completar, deslizar para eliminar, tocar para abrir acciones
    └── categories/
        ├── categories.page.*         # Lista, contadores y CRUD de categorías
        └── category-form.component.* # Modal para crear/editar categoría
```

## Decisiones

- **Estado con signals**: `TaskStore` expone tareas y categorías como signals de solo lectura y el filtro activo como signal editable; `filteredTasks`, `counts` y `categoryById` son `computed`; tareas y categorías solo cambian a través de los métodos del store.
- **Persistencia asíncrona y selectiva**: tareas y categorías viven en claves separadas (`tasks:v1` y `categories:v1`); con debounce solo se reescriben las claves con cambios y, si IndexedDB no está disponible, se usa `localStorage`.
- **Rutas lazy e imports profundos**: cada pantalla va en su propio chunk (`tasks-page`, `categories-page`) y cada componente de Ionic se importa desde su propia ruta (`@ionic/angular/ion-button`…), así `main` solo lleva lo que usa la app al arrancar. El budget de `angular.json` hace fallar el build si se vuelve a importar desde `@ionic/angular`.
- **Lista virtualizada**: `cdk-virtual-scroll-viewport` con filas de altura fija; con 5.000 tareas solo existen unas 26 filas en el DOM.
- **Guardado al salir**: los cambios pendientes se escriben de inmediato en `pause` (Cordova) y al ocultar la pestaña.

## Rendimiento

Medido con build de producción, CPU 4× más lenta, viewport de 390×844 y mediana de 3 corridas. Metodología y detalle en [`docs/performance.md`](docs/performance.md).

| Métrica                        | Antes  | Después |
| ------------------------------ | ------ | ------- |
| Bundle inicial (raw)           | 976 kB | 523 kB  |
| Generar 5.000 tareas           | 18.8 s | 0.40 s  |
| Marcar 1 tarea con 5.000       | 3.3 s  | 0.14 s  |
| Nodos del DOM con 5.000 tareas | 45.060 | 325     |
| Heap de JavaScript             | 121 MB | 6.8 MB  |
| First Contentful Paint         | 392 ms | ~510 ms |

El FCP sube unos 100 ms porque el CDK agrega código a la carga inicial; a cambio, el tiempo de cada interacción deja de depender de la cantidad de tareas.

## Capturas

Las capturas de cada etapa se guardan en [`docs/screenshots/`](docs/screenshots/).

### Categorías y tareas

| Tareas con categorías                                                                    | Filtro por categoría                                                               | Acciones de una tarea                                                          |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![Tareas con categorías](docs/screenshots/2026-12-17_10-06/01-tareas-con-categorias.png) | ![Filtro por categoría](docs/screenshots/2026-12-17_10-06/02-tareas-filtradas.png) | ![Hoja de acciones](docs/screenshots/2026-12-17_10-06/03-hoja-de-acciones.png) |

| Categorías                                                         | Nueva categoría                                                                           | Eliminar categoría                                                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| ![Categorías](docs/screenshots/2026-12-17_10-06/04-categorias.png) | ![Formulario de categoría](docs/screenshots/2026-12-17_10-06/05-formulario-categoria.png) | ![Confirmar eliminación](docs/screenshots/2026-12-17_10-06/06-confirmar-eliminar-categoria.png) |

### Rendimiento

| 5.000 tareas con scroll virtual                                                                   |
| ------------------------------------------------------------------------------------------------- |
| ![5.000 tareas virtualizadas](docs/screenshots/2026-12-17_10-06/07-5000-tareas-virtualizadas.png) |
