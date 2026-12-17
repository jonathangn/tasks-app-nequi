# Respuestas

## 1. ¿Cuáles fueron los principales desafíos que enfrentaste al implementar las nuevas funcionalidades?

- **Que la app siguiera fluida con miles de tareas.** Con un generador de 5.000 tareas medí la línea base: crearlas tardaba 18,8 s, marcar una sola tarea 3,3 s y el DOM llegaba a 45.060 nodos. El reto fue virtualizar la lista dentro de Ionic: `cdk-virtual-scroll-viewport` usado como contenedor de scroll de `ion-content` (`ion-content-scroll-host`, con `scrollY` desactivado) y filas de altura fija de 64 px para que el cálculo de posiciones sea exacto.
- **No perder datos sin bloquear la UI.** Guardo en IndexedDB con escrituras agrupadas (debounce de 300 ms) y solo reescribo la clave que cambió (`tasks:v1` o `categories:v1`). El riesgo era cerrar la app dentro de esa ventana, así que las escrituras pendientes se envían de inmediato en el evento `pause` de Cordova y al ocultarse la pestaña.
- **El feature flag en tiempo real.** Un detalle fácil de pasar por alto: al recibir `onConfigUpdate` no sirve volver a llamar `fetchAndActivate`, porque respeta el intervalo mínimo de consulta (60 s) y puede devolver el valor anterior. Uso `activate()`, porque el SDK ya trae la configuración nueva cuando dispara el evento. También diseñé el apagado para que sea seguro: se ocultan la UI y la ruta, el filtro vuelve a "Todas" y las tareas nuevas se crean sin categoría, pero no se borra ningún dato.
- **Tests estables.** Con las animaciones de Ionic desactivadas, un segundo deslizamiento sobre la misma fila fallaba porque la anterior aún no se había cerrado; ahora el test espera a que termine. Además, dos e2e empezaron a fallar porque dependían del valor publicado en la consola de Firebase. Los tests bloquean esa red y no dependen de un servicio externo.

## 2. ¿Qué técnicas de optimización de rendimiento aplicaste y por qué?

Medí antes y después con build de producción, CPU 4× más lenta, viewport de teléfono y mediana de 3 corridas. El detalle está en `docs/performance.md`.

| Métrica                  | Antes  | Después |
| ------------------------ | ------ | ------- |
| Bundle inicial           | 976 kB | 523 kB  |
| Generar 5.000 tareas     | 18,8 s | 0,40 s  |
| Marcar 1 tarea con 5.000 | 3,3 s  | 0,14 s  |
| Nodos del DOM con 5.000  | 45.060 | 325     |
| Heap de JavaScript       | 121 MB | 6,8 MB  |

- **Carga inicial:** rutas lazy por pantalla e imports profundos de Ionic (`@ionic/angular/ion-button`…) en lugar del índice que reexporta todo. Así el bundle inicial bajó casi a la mitad, y un budget en `angular.json` hace fallar el build si vuelve a crecer. Firebase se carga con `import()` después del primer render, en un chunk aparte, y no suma al bundle inicial.
- **Muchas tareas:** scroll virtual con CDK, donde solo existen unas 26 filas aunque haya 5.000 tareas. El estado vive en signals con `computed` memoizados (lista filtrada, contadores por categoría y un `Map` de categorías por id, para no buscar en cada fila) y `trackBy` por id.
- **Memoria e IO:** IndexedDB asíncrono vía `idb-keyval` con escrituras agrupadas, solo de la clave que cambió.
- **El costo, medido:** los imports profundos no movieron el FCP en red local, y el CDK lo subió unos 100 ms (392 → ~510 ms). Lo acepté porque, a cambio, ninguna interacción depende ya de la cantidad de tareas.

## 3. ¿Cómo aseguraste la calidad y mantenibilidad del código?

- **Separación clara:** modelos, un store con toda la lógica de estado (signals de solo lectura hacia afuera), un adaptador de almacenamiento y un servicio de flags. Las pantallas solo presentan y delegan.
- **Pruebas:**
  - 55 tests unitarios con Vitest: store, componentes, servicio de Remote Config con Firebase simulado y guard de rutas.
  - 5 tests e2e con Playwright, que cubren el flujo de tareas, categorías, acciones, la lista con 5.000 tareas y el flag apagado. También generan capturas numeradas de cada etapa.
- **CI en GitHub Actions:** en cada push corren tests y build, y se generan el APK (Ubuntu) y el IPA sin firma (macOS). Con un tag se publica un Release con ambos archivos.
- **Guardas automáticas:** TypeScript estricto, Prettier y budgets de tamaño en `angular.json`.
- **Historia legible:** commits pequeños y descriptivos, cada uno con su funcionalidad, sus tests y su documentación.
- **Documentación:** el README cubre instalación, scripts, decisiones, el flag y cómo cambiarlo, y los resultados de rendimiento. `docs/performance.md` tiene la metodología y las mediciones.
