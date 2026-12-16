# Tasks · APP · Nequi

Aplicación de tareas (To-Do) construida con **Ionic 9 + Angular 22** como solución a la prueba técnica de Desarrollador Front-end Senior de Nequi.

> Estado: **app base** — crear, completar y eliminar tareas con persistencia local. Pendiente: categorías, feature flag con Firebase Remote Config, builds Cordova (Android/iOS) y optimizaciones de rendimiento.

## Stack

| Área | Tecnología |
| --- | --- |
| UI | Ionic 9 (standalone) |
| Framework | Angular 22 (standalone, signals, zoneless, OnPush) |
| Persistencia | IndexedDB vía `idb-keyval`, con respaldo en `localStorage` |
| Tests unitarios | Vitest (`ng test`) |
| Tests E2E | Playwright |

## Requisitos

- Node.js 22 LTS o superior
- npm 11

## Puesta en marcha

```bash
npm install
npm start            # ng serve → http://localhost:4200
```

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm start` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Build de producción en `www/` (lista para Cordova) |
| `npm test` | Tests unitarios con Vitest |
| `npm run e2e` | Flujo completo en navegador con Playwright (levanta `ng serve` si no está corriendo) |
| `SCREENSHOTS=1 npm run e2e` | Guarda capturas en `docs/screenshots/<fecha_hora>/` |

La primera vez que uses Playwright instala el navegador con `npx playwright install chromium`.

## Estructura

```
src/app/
├── core/
│   ├── models.ts            # Modelo Task y generación de ids
│   ├── storage-service.ts   # Adaptador IndexedDB → localStorage
│   └── task-store.ts        # Estado con signals y guardado con debounce
└── features/tasks/
    ├── tasks.page.*         # Página de tareas (ruta lazy /tasks)
    └── task-item.component.*# Fila de tarea: completar y deslizar para eliminar
```

## Decisiones

- **Estado con signals**: `TaskStore` expone las tareas como signal de solo lectura; los componentes no mutan el estado directamente.
- **Persistencia asíncrona y con debounce**: los cambios se agrupan antes de escribir para no bloquear la UI; si IndexedDB no está disponible, se usa `localStorage`.
- **Rutas lazy** desde el inicio, cada pantalla nueva no incrementa el bundle inicial.

## Capturas

Las capturas de cada fase se guardan en [`docs/screenshots/`](docs/screenshots/).
