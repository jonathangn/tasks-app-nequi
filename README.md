# Tasks · APP · Nequi

Aplicación de tareas (To-Do) construida con **Ionic 9 + Angular 22** como solución a la prueba técnica de Desarrollador Front-end Senior de Nequi.

> Estado: **versión 1.1** — tareas con categorías, filtros con contadores, acciones por tarea y gestión de categorías con persistencia local; lista virtualizada probada con 5.000 tareas; feature flag `categories_enabled` con Firebase Remote Config; builds Cordova para Android e iOS generados por CI; WebView iOS a pantalla completa con safe areas.

## Descargas

En [Releases](https://github.com/jonathangn/tasks-app-nequi/releases/latest), generados por GitHub Actions en cada tag `v*`:

- `Tareas-debug.apk`: Android 7.0+ (API 24). Se instala directo, permitiendo orígenes desconocidos.
- `Tareas-unsigned.ipa`: iOS 13+, **sin firma** (no hay cuenta de Apple Developer). Para instalarlo en un iPhone hay que firmarlo de nuevo (Xcode con Apple ID gratuito, Sideloadly o AltStore).

## Respuestas de la prueba

Desafíos, técnicas de optimización y cómo se aseguró la calidad: [`docs/respuestas.md`](docs/respuestas.md).

## Stack

| Área            | Tecnología                                                 |
| --------------- | ---------------------------------------------------------- |
| UI              | Ionic 9 (standalone)                                       |
| Framework       | Angular 22 (standalone, signals, zoneless, OnPush)         |
| Persistencia    | IndexedDB vía `idb-keyval`, con respaldo en `localStorage` |
| Lista           | Scroll virtual con `@angular/cdk`                          |
| Feature flags   | Firebase Remote Config (carga diferida)                    |
| Nativo          | Cordova (cordova-android 15, cordova-ios 8)                |
| CI              | GitHub Actions: tests, APK, IPA sin firma y Release        |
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
| `npm run android:apk`       | APK debug con Cordova (requiere Android SDK y Java 17)                               |
| `npm run ios:ipa`           | IPA sin firma en `dist/` (requiere macOS y Xcode)                                    |

La primera vez que uses Playwright instala el navegador con `npx playwright install chromium`.

## Android e iOS (Cordova)

La app web se compila en `www/` y Cordova la empaqueta. Las plataformas no se versionan: se agregan en cada máquina.

### Android

Requisitos: Android Studio (SDK 36 y build-tools 36), Java 17 y Gradle.

```bash
npm run build
npx cordova platform add android
npx cordova build android --debug     # APK en platforms/android/app/build/outputs/apk/debug/
npx cordova emulate android           # en un emulador creado desde Android Studio
npx cordova run android --device      # en un teléfono con depuración USB
```

### iOS

Requisitos: macOS con Xcode 15+ (probado con Xcode 16.2).

```bash
npm run build
npx cordova platform add ios
npx cordova emulate ios               # en el simulador
npm run ios:ipa                       # IPA sin firma en dist/Tareas-unsigned.ipa
```

Para correrla en un iPhone real, abre `platforms/ios/*.xcworkspace` (o `.xcodeproj`) en Xcode, elige tu Apple ID en _Signing & Capabilities_ y ejecuta.

El plugin local `cordova-plugins/cordova-plugin-ios-safe-area` extiende el WKWebView detrás de las safe areas en iPhone (notch/Dynamic Island e indicador inferior) y desactiva los insets automáticos; Ionic compensa el contenido con `viewport-fit=cover` y `env(safe-area-inset-*)`.

## Remote Config (Firebase)

- El config web de Firebase (proyecto `tasks-nequi`) está en `src/environments/environment.ts`; no es secreto, viaja en cualquier cliente web.
- Parámetro remoto: `categories_enabled` (booleano, por defecto `true`).
- Firebase se carga de forma diferida después del primer render; si falla o no hay red, se mantiene el último valor cacheado en `localStorage` o el valor por defecto.
- Cambios en vivo mediante `onConfigUpdate`: la UI se actualiza sin reiniciar.
- Para cambiarlo: consola de Firebase → Remote Config → `categories_enabled` → `false` → Publicar cambios. Con la app abierta, las categorías desaparecen en segundos; al volver a `true`, reaparecen.
- Con el flag apagado se ocultan chips, selector, enlace y categoría por fila, se bloquea `/categories`, el filtro vuelve a `Todas` y las tareas nuevas se crean sin categoría; los datos existentes no se borran.

## Estructura

```
src/app/
├── core/
│   ├── models.ts                       # Task, Category, filtros y generación de ids
│   ├── remote-config.service.ts        # Flag categories_enabled con Firebase Remote Config
│   ├── storage-service.ts              # Adaptador IndexedDB → localStorage
│   └── task-store.ts                   # Estado con signals, computed y guardado con debounce
└── features/
    ├── tasks/
    │   ├── tasks.page.*                # Tareas, chips de filtro y alta con categoría
    │   └── task-item.component.*       # Fila: completar, deslizar para eliminar, tocar para abrir acciones
    └── categories/
        ├── categories-enabled.guard.ts # Bloquea /categories con el flag apagado
        ├── categories.page.*           # Lista, contadores y CRUD de categorías
        └── category-form.component.*   # Modal para crear/editar categoría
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
