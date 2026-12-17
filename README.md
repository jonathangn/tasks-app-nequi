# Tasks · APP · Nequi

Aplicación de tareas (To-Do) construida con **Ionic 9 + Angular 22** como solución a la prueba técnica de Desarrollador Front-end Senior de Nequi.

> Estado: **categorías** — tareas con categorías, filtros con contadores, asignación de categoría, acciones por tarea (renombrar, cambiar categoría y eliminar) y gestión de categorías con persistencia local. Pendiente: feature flag con Firebase Remote Config, builds Cordova (Android/iOS) y optimizaciones de rendimiento.

## Stack

| Área            | Tecnología                                                 |
| --------------- | ---------------------------------------------------------- |
| UI              | Ionic 9 (standalone)                                       |
| Framework       | Angular 22 (standalone, signals, zoneless, OnPush)         |
| Persistencia    | IndexedDB vía `idb-keyval`, con respaldo en `localStorage` |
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
    │   ├── tasks.page.*     # Tareas, chips de filtro y alta con categoría
    │   └── task-item.component.*  # Fila: completar, deslizar para eliminar, tocar para abrir acciones
    └── categories/
        ├── categories.page.*        # Lista, contadores y CRUD de categorías
        └── category-form.component.*# Modal para crear/editar categoría
```

## Decisiones

- **Estado con signals**: `TaskStore` expone tareas y categorías como signals de solo lectura y el filtro activo como signal editable; `filteredTasks`, `counts` y `categoryById` son `computed`; tareas y categorías solo cambian a través de los métodos del store.
- **Persistencia asíncrona y selectiva**: tareas y categorías viven en claves separadas (`tasks:v1` y `categories:v1`); con debounce solo se reescriben las claves con cambios y, si IndexedDB no está disponible, se usa `localStorage`.
- **Rutas lazy**: cada pantalla va en su propio chunk (`tasks-page`, `categories-page`). El bundle inicial aún incluye Ionic completo por los imports de `@ionic/angular`; pendiente optimización.

## Capturas

Las capturas de cada etapa se guardan en [`docs/screenshots/`](docs/screenshots/).

### Categorías

| Tareas con categorías                                                                    | Filtro por categoría                                                               | Acciones de una tarea                                                          |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![Tareas con categorías](docs/screenshots/2026-12-17_02-08/01-tareas-con-categorias.png) | ![Filtro por categoría](docs/screenshots/2026-12-17_02-08/02-tareas-filtradas.png) | ![Hoja de acciones](docs/screenshots/2026-12-17_02-08/03-hoja-de-acciones.png) |

| Categorías                                                         | Nueva categoría                                                                           | Eliminar categoría                                                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| ![Categorías](docs/screenshots/2026-12-17_02-08/04-categorias.png) | ![Formulario de categoría](docs/screenshots/2026-12-17_02-08/05-formulario-categoria.png) | ![Confirmar eliminación](docs/screenshots/2026-12-17_02-08/06-confirmar-eliminar-categoria.png) |
