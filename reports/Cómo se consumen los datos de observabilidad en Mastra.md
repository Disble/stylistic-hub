# Cómo se consumen los datos de observabilidad en Mastra

Alcance: qué se puede hacer con los datos de observabilidad ya almacenados (trazas/spans, métricas, logs, scores, feedback, datasets/experimentos). No se repite captura ni almacenamiento. Fuente: clon de `mastra-ai/mastra` (commit 2e1c7acc), leído sin ejecutar nada. Todas las rutas son relativas a la raíz del clon. Donde una afirmación proviene de la documentación del propio repositorio se cita el `.mdx`; donde proviene del código, el archivo y la línea. Lo que no se pudo confirmar está en la sección final "Sin verificar".

## Resumen

1. **Studio (open source)** tiene siete pantallas de lectura: Metrics (`/metrics`), Traces / Spans / Threads (`/traces`, `/spans`, `/threads`), Logs (`/logs`), Scorers (`/scorers`), y, si el servidor declara la función `datasets`, Datasets y Experiments (con comparación y cola de revisión). Desde una traza se puede puntuar con un scorer, dejar feedback, guardarla como item de dataset y descargarla como JSON.
2. **Capa de consulta**: el servidor expone rutas `/api/observability/*` con cuatro familias de consulta estructurada (traces, spans, metrics, scores/feedback), cada una con `aggregate`, `breakdown`, `timeseries` y `percentiles` donde aplica, más rutas de descubrimiento y una ruta de capacidades que Studio usa para decidir qué mostrar. Las agregaciones se calculan al consultar, sobre eventos almacenados.
3. **Consumo por agentes y scripts**: existe un servidor MCP integrado (`/api/mcp`) con dos toolsets de lectura de observabilidad (`observability` y `observability_analytics`), una CLI (`mastra api trace|span|log|metric|score|feedback|dataset|experiment`), el SDK `@mastra/client-js`, hooks de React y rutas HTTP. Además hay un MCP alojado en Mastra Platform con herramientas de lectura y de escritura (dashboards, anotaciones). Esto corrige la hipótesis de partida: sí existe un MCP que lee observabilidad.
4. **Límites**: las métricas y las consultas avanzadas dependen del backend (DuckDB, ClickHouse vNext, Postgres vNext o memoria; LibSQL solo guarda trazas). Dashboards personalizados, alertas, anotaciones, búsqueda de palabras en el contenido de spans, importación de trazas y Trace Intelligence son del producto alojado (Platform); el clon trae piezas de interfaz y esquemas de esos módulos, pero no rutas del servidor open source ni rutas en Studio que los monten.
5. **Discrepancias docs/código** detectadas (detalle al final): el diseño de Metrics descrito en la documentación de Studio no coincide con el que renderiza el código actual, y la documentación promete búsqueda de texto en Logs que el código no muestra.

---

## 1. Pantallas de Studio sobre observabilidad

Rutas de Studio: `packages/playground/src/App.tsx:305-306` (`/logs`, `/scorers`), `:311` (`/metrics`), `:313` (`/intelligence`), `:327-329` (`/traces`, `/spans`, `/threads`), `:333-343` (`/traces/:traceId` y `/observability` redirigen a `/traces`), `:469-510` (datasets y experimentos, condicionados por `coreFeatures.has('datasets')` en `:171`). Las pestañas de trazas por agente y por workflow están en `:392` y `:460`.

### 1.1 Metrics (`/metrics`)

**Rango de tiempo.** Presets 24 horas (por defecto), 3, 7, 14 y 30 días, más rango personalizado (`packages/playground-ui/src/domains/metrics/hooks/use-metrics.tsx:12-20`; `packages/playground/src/pages/metrics/index.tsx:42-67`). El rango y los filtros viven en la URL (`period`, `dateFrom`, `dateTo`) y los filtros se recuerdan en `localStorage` (`index.tsx:124-158`; `packages/playground-ui/src/domains/metrics/metrics-filters.ts:58-88`).

**Filtros.** Tipo de primitiva raíz (Agent, Workflow, Scorer, Ingest, Classifier, MCP Server) y filtros por tags, nombre de entidad, runId, threadId, sessionId, requestId, resourceId, userId, organizationId, serviceName, environment, experimentId, provider y model (`metrics-filters.ts:18-25`, `:35-50`). Las opciones de tags, entidades, servicios y entornos vienen de las rutas de descubrimiento (`pages/metrics/index.tsx:196-199`).

**Dos diseños de página.** El código elige entre `unified` y `legacy` según las capacidades del servidor: `unified` exige `traceAggregate` y `spanAggregate` (`packages/playground-ui/src/domains/metrics/lib/aggregate-gates.ts:87-92`; `pages/metrics/index.tsx:274`). Nunca se mezclan.

*Diseño unified* (`pages/metrics/index.tsx:274-290`):

| Tarjeta | Qué muestra | Origen |
| - | - | - |
| Breakdown | Tabla con pestañas por proyecto (solo en páginas multiproyecto), agente, workflow, herramienta, modelo, thread y entorno. Columnas: nombre, proyecto/recurso donde aplica, Errors, P95 latency, Tokens, Cost (solo agentes, modelos, hilos, entornos según `hasUsage`), conteo (Traces o Spans) y % Change. Las columnas se ordenan; la franja y la columna Share muestran el reparto de ejecuciones. | `packages/playground-ui/src/domains/metrics/components/breakdown/breakdown-columns.tsx:13-136`; `breakdown-frame.tsx:7-14`; `lib/breakdown.ts:14-18`, `:49-57` |
| Token usage / Model cost | Barras apiladas por intervalo; vista Tokens (Input, Cache read, Output) o Cost. | `components/token-usage-card.tsx:20-35` |
| Agent runs / Failure rate | Completed vs Failed por intervalo, o porcentaje de fallos. | `components/agent-runs-card.tsx:16-28`; `failure-rate-card.tsx:16` |
| Latency | Líneas P50, P95 y P99; se elige agentes, workflows o herramientas. | `components/latency-card.tsx:24-39` |
| Resources and threads | Líneas de ids distintos: Resources, Threads, Users, Sessions. | `components/distinct-ids/distinct-ids-card.tsx:20`; `lib/distinct-ids.ts:8-13` |

*Diseño legacy* (servidores sin esos agregados; `pages/metrics/index.tsx:292-309`): Token usage, Agent runs, Latency, Agent runs/Workflow runs/Tool calls (ranking con tasa de error; `trace-volume-card.tsx:22-26`), Usage by agent/model/thread (`usage-card.tsx:15-19`) y una tarjeta Scores con el promedio por scorer a lo largo del tiempo (`components/scores-card.tsx:12`; host en `packages/playground/src/domains/metrics/components/cards/scores.tsx:13`). La tarjeta Scores solo aparece en el diseño legacy.

**Comparación con el periodo previo.** La columna "% Change" del Breakdown compara contra la ventana anterior de igual duración (`lib/time-window.ts:2`, `lib/breakdown-requests.ts:30-96`) para cinco métricas: volumen, tasa de error, P95, tokens y coste (`lib/breakdown-table.ts:16`, `:104-125`). Las filas nuevas se rotulan "New".

**Resolución temporal.** El servidor responde en cubos de 1 h o 1 d; las barras se agrupan para dar unas 24-30 por rango (24 h cada 1 h, 3 d cada 3 h, 7 d cada 6 h, 14 d cada 12 h, 30 d cada 1 d) (`client-sdks/react/src/hooks/metrics/bucket-plan.ts:1-37`).

**Drill-down métrica → traza/logs.** Hacer clic en una fila o en un tramo de tiempo navega a `/traces` o `/logs` con los filtros del dashboard más el alcance de la tarjeta (tipo/nombre de entidad, thread, entorno, modelo, proveedor, estado `error` y ventana temporal exacta) (`packages/playground-ui/src/domains/metrics/drilldown.ts:56-81`; `pages/metrics/index.tsx:240-262`). En las pestañas de agente, workflow y herramienta el drill-down busca trazas que contengan al menos un span de ese tipo y entidad, aunque no sea la raíz (`drilldown.ts:75-80`; `lib/breakdown-table.ts:92`). Botones "View in Traces" y "View errors in Logs" en las tarjetas.

**Estados vacíos y deshabilitados.**
- Sin soporte de métricas en el almacenamiento: pantalla "Metrics are not available with your current storage", con el texto "Metrics require ClickHouse, DuckDB, Postgres v-next, Spanner, or in-memory storage..." y enlace a la documentación (`packages/playground/src/domains/metrics/components/metrics-storage-gate.tsx:50-73`).
- Memoria en proceso: aviso "Metrics are not persisted" (`pages/metrics/index.tsx:225-231`).
- Errores 401/403 y fallos de carga: estados de sesión caducada, permiso denegado y error genérico (`index.tsx:196-222`; `metrics-capability-error.tsx:7-11`).
- Tarjeta cuyo agregado no existe en el servidor: se oculta; si un filtro de página no tiene equivalente en ese agregado: "Not available with a ... filter" (`aggregate-gates.ts:18-24`; `components/breakdown-card.tsx:7-40`).
- La decisión de soportar métricas sale de la capacidad `metrics` o, en servidores antiguos, del nombre de la clase del almacén (ClickHouse vNext, DuckDB, memoria, Spanner, Postgres vNext); en Platform siempre es verdadera (`packages/playground/src/domains/configuration/hooks/use-observability-storage-capabilities.ts:4-29`).

### 1.2 Traces, Spans y Threads (`/traces`, `/spans`, `/threads`)

**Tres listas con un conmutador** (`packages/playground-ui/src/domains/traces/components/traces-spans-switch.tsx:10-18`). Studio ofrece Spans y Threads siempre, y el servidor decide si se muestran (`packages/playground/src/pages/traces/features.ts:1`). La lista de trazas tiene además dos modos, "Traces (default)" y "Branches" (`trace-filters.ts:123-133`), respaldado por `GET /observability/branches` (`packages/server/src/server/handlers/observability.ts:221-253`): una fila por span ancla (agent run, workflow run, tool call), no por traza raíz.

**Rango de fechas.** `all`, últimas 24 h, 3, 7, 14 y 30 días, y personalizado (`trace-filters.ts:138-146`). Arrastrar sobre el histograma de barras (trazas y errores por cubo) acota la lista al intervalo elegido; el histograma no se pinta si el servidor no agrega trazas, si la ventana excede lo que agrega o si se filtra por estado `running` (`traces-explorer/traces-explorer-histogram.tsx:17-24`).

**Filtros.** Estado (Running, Success, Error), tipo de primitiva raíz, y un editor de predicados con grupos lógicos. Campos disponibles: tags, entityId, entityName, traceId, durationMs, timeToFirstChunkMs, timeToFirstTokenMs, runId, threadId, sessionId, requestId, resourceId, userId, organizationId, serviceName, environment, experimentId, outcome, stopReason; campos de spans relacionados (name, spanType, model, provider, duración, error, input, output, previews y "all"); de scores (scorerId, score); de feedback (feedbackType, value, comment); y claves de `metadata.<clave>` descubiertas (`trace-filters.ts:148-189`, `:97-112`). Cada filtro admite operador (`is`, `in`, `exists`, `matches`, `hasAllTokens`, etc.) (`trace-filters.ts:191-200`).

**Columnas.** El menú Columns activa o desactiva: Type, Input, Output, Duration, Time to first chunk, Time to first token, End time, Environment, Model, Provider, Input/Output/Total tokens y Estimated cost; columnas personalizadas Trace ID, Thread ID, Resource ID y Primitive ID; y columnas de metadata por clave (`traces/trace-list-columns.ts:1-40`, `:56-125`). Spans y Threads ofrecen catálogos más reducidos y no llevan uso ni metadata (`trace-list-columns.ts:84-117`). La selección se guarda por servidor en el navegador (`studio/observability.mdx:91`). Las columnas de tokens y coste exigen un almacén con métricas (`docs/src/content/en/docs/studio/observability.mdx:97`).

**Panel de traza** (se abre al seleccionar una fila):
- Línea de tiempo y árbol de spans con navegación anterior/siguiente (`packages/playground-ui/src/domains/traces/components/trace-panel/`, `trace-span-timeline.tsx`, `trace-span-tree.tsx`).
- Cabecera con inicio, duración, tokens y coste estimado de toda la traza (`trace-panel/trace-panel-header.tsx:217-229`, `:429-437`).
- Barra de acciones: Scores (lista y botón "Score trace"), Feedback, "Add to dataset", abrir como página y "Download trace JSON" (`packages/playground/src/domains/traces/components/studio-trace-toolbar.tsx:20-37`; `trace-panel-header.tsx:294-334`; `studio-download-button.tsx:4-8`). La descarga baja la traza completa como `trace-<id>.json` con cada span, su input, output, metadata y atributos (`hooks/use-download-trace-json.ts:7-22`; `docs/src/content/en/docs/studio/observability.mdx:101`).
- Mensajes de la conversación de la traza y, si hay thread, "Open full thread" (`traces-explorer` panel; `packages/playground/src/pages/traces/traces-open-full-thread-button.tsx`).

**Detalle de span.** Cuatro pestañas: Details, Input, Output y Feedback (`span-data-panel/span-tab-labels.tsx:9-14`; `packages/playground/src/domains/traces/components/studio-span-detail.tsx:17-43`). Details muestra, según el span: causa de fallo o de parada (outcome/stopReason), cambios de prompt hechos por un procesador, modelo y proveedor, motivo de finalización, tiempo al primer chunk y velocidad, uso de tokens, tiempos, identificadores (span, traza, padre, sesión, thread, petición, usuario, organización, experimento y tags), Metadata y Attributes en JSON (`span-data-panel/span-data-panel-parts.tsx:136-137`, `:335-411`, `:425`; `span-prompt-impact.ts:1-40`). El uso de tokens se desglosa en Input y Output con cached, cache write, reasoning, text, audio e image (`span-token-usage.utils.ts:13-45`). Input y Output pintan mensajes, llamadas a herramientas y herramientas disponibles, con aviso "Token Limit Exceeded" cuando aplica (`span-data-panel-parts.tsx:269-309`, `:470`).

**Estados vacíos.** Con un almacén sin consulta de trazas (`queryTraces`, por ejemplo LibSQL), Studio oculta "Add metadata column" y los filtros avanzados de metadata y tags (`studio/observability.mdx:93-95`). Las columnas de coste/tokens no se muestran en la vista Branches (`:97`).

### 1.3 Logs (`/logs`)

Lista con columnas Date, Time, Level, Entity y Message (`packages/playground-ui/src/domains/logs/components/logs-list-view-root.tsx:74-79`), ordenada por tiempo. Presets 24 h a 30 días y rango personalizado; conmutadores por nivel (con "Show only X"/"Show all levels") (`logs-level-toggles.tsx:25-40`); filtros por nivel, tags, nombre y tipo de entidad, traceId, spanId, runId, threadId, sessionId, requestId, resourceId, userId, organizationId, serviceName, environment, experimentId (`log-filters.ts:68-84`). El panel de detalle muestra mensaje, valores estructurados y metadata, con botones "Trace" y "Span" que saltan a la traza correlacionada (`log-data-panel.tsx:18-31`, `:75-94`). Mensaje vacío con consejo "Pick a wider range or lower the logging level" (`no-logs-info.tsx:19`).

### 1.4 Scorers (`/scorers`, `/scorers/:scorerId`)

Lista de scorers registrados; el detalle muestra la lista de scores del scorer con ordenación por fecha y por valor (solo sobre las páginas cargadas, porque la ruta no ordena en servidor), filtro por entidad (agente o workflow), columnas conmutables Input y Entity, y panel de detalle con valor, razón, input, output y prompts del juez; desde ahí se puede guardar el resultado como item de dataset (`packages/playground/src/pages/scorers/scorer/index.tsx:32`, `:60-85`; `domains/scores/components/scores-columns.tsx`, `studio-score-as-item-dialog.tsx`; `docs/src/content/en/docs/evals/overview.mdx:195-207`).

### 1.5 Datasets, Experiments, comparación y cola de revisión

Visibles solo si el servidor declara la función `datasets` (`App.tsx:171`, `:467-510`).

- **Datasets**: crear, elegir esquemas, añadir items con editores JSON, importar CSV/JSON, versiones, comparar versiones y fijar una versión (`docs/src/content/en/docs/evals/datasets.mdx:55-63`, `:252-290`).
- **Experimentos**: lanzar desde un item ("Run Experiment") eligiendo objetivo, scorers y opciones; lista con columnas Experiment, Description, Dataset, Target, Status ("Run completed", "Run in progress", "Run failed", "Run queued"), Items, Processed, Errored, Duration, Avg duration, Tokens, Cost, Review y Date (las columnas de duración media, tokens y coste solo con métricas) (`packages/playground-ui/src/domains/experiments/components/experiment-columns.ts:7-32`; `docs/src/content/en/docs/evals/experiments.mdx:44-52`). La página de un experimento tiene KPIs de coste, coste del juez, duración, tokens y puntuación media (`experiment-kpis.ts:1-40`) y resultados por item con salida, scores, razones y traza de ejecución.
- **Comparación**: de dos a diez experimentos contra un baseline, item por item; menú "Metrics" para ocultar Cost, Judge cost, Duration, Avg score, Tokens, Errors y cada scorer (preferencia en `localStorage`) (`packages/playground-ui/src/domains/experiments/components/comparison/compare-metrics-menu.tsx:12-19`; `packages/server/src/server/handlers/datasets.ts:1408-1425`).
- **Cola de revisión** (`/experiments/review-queue`): lista cada resultado pendiente de revisión, filtrable por tipo y id de objetivo, experimento, estado y etiqueta; estados `needs-review`, `reviewed`, `complete` (`packages/playground/src/pages/experiments/review-queue/index.tsx:21-60`; `datasets.ts:804-820`). Depende de la consulta de trazas del servidor ("Servers without the trace-query API don't expose feedback either", `index.tsx:47`).

### Tabla de funcionalidades (sección 1)

| Funcionalidad | Qué permite | Dónde está (path:line) |
| - | - | - |
| Dashboard Metrics (diseño unified) | Breakdown por proyecto/agente/workflow/herramienta/modelo/thread/entorno con errores, P95, tokens, coste, % de cambio; gráficos de tokens/coste, ejecuciones/fallos, latencia P50/P95/P99 e ids distintos | `packages/playground/src/pages/metrics/index.tsx:274-290`; `packages/playground-ui/src/domains/metrics/components/breakdown/breakdown-columns.tsx:13-136` |
| Dashboard Metrics (diseño legacy) | Tokens, ejecuciones, latencia, volumen por entidad, uso por agente/modelo/thread y scores medios | `packages/playground/src/pages/metrics/index.tsx:292-309` |
| Presets y rango personalizado | 24 h, 3, 7, 14, 30 días y rango propio, en la URL | `packages/playground-ui/src/domains/metrics/hooks/use-metrics.tsx:12-20`; `metrics-date-presets.ts:5-12` |
| Comparación con periodo previo | % de cambio de volumen, errores, P95, tokens y coste | `packages/playground-ui/src/domains/metrics/lib/breakdown-table.ts:16`, `:104-125` |
| Drill-down métrica a trazas/logs | Navega con filtros y ventana exacta | `packages/playground-ui/src/domains/metrics/drilldown.ts:56-81` |
| Estado sin soporte de métricas | Pantalla explicativa; aviso en memoria | `packages/playground/src/domains/metrics/components/metrics-storage-gate.tsx:50-73`; `pages/metrics/index.tsx:225-231` |
| Lista de trazas con modos Traces/Branches | Una fila por traza raíz o por span ancla | `packages/playground-ui/src/domains/traces/trace-filters.ts:123-133`; `packages/server/src/server/handlers/observability.ts:221` |
| Lista de spans y de threads | Vistas alternativas de la misma exploración | `packages/playground-ui/src/domains/traces/components/traces-spans-switch.tsx:10-18` |
| Filtros avanzados y búsqueda en contenido | Predicados con grupos, metadata, spans relacionados, scores y feedback | `packages/playground-ui/src/domains/traces/trace-filters.ts:148-189` |
| Histograma con zoom | Trazas/errores por cubo y zoom por arrastre | `packages/playground-ui/src/domains/traces/components/traces-explorer/traces-explorer-histogram.tsx:17-24` |
| Columnas configurables | Tokens, coste, tiempos, metadata, ids | `packages/playground-ui/src/domains/traces/trace-list-columns.ts:1-125` |
| Panel de traza | Árbol/línea de tiempo, uso total, scores, feedback, dataset, JSON | `packages/playground/src/domains/traces/components/studio-trace-toolbar.tsx:20-37` |
| Detalle de span | Input/Output, modelo, tokens desglosados, tiempos, ids, metadata, atributos, cambios de prompt | `packages/playground-ui/src/domains/traces/components/span-data-panel/span-data-panel-parts.tsx:136-411` |
| Descarga de traza | `trace-<id>.json` con todos los spans | `packages/playground/src/domains/traces/hooks/use-download-trace-json.ts:7-22` |
| Pantalla de Logs | Filtros, niveles, rango, panel con salto a traza/span | `packages/playground-ui/src/domains/logs/components/log-data-panel.tsx:18-94` |
| Scorers y sus scores | Lista, detalle del score, guardar como item | `packages/playground/src/pages/scorers/scorer/index.tsx:32-85` |
| Experimentos, comparación, cola de revisión | KPIs, resultados por item, comparar 2-10, revisar | `packages/playground-ui/src/domains/experiments/components/experiment-columns.ts:7-32`; `packages/playground/src/pages/experiments/review-queue/index.tsx:21-60` |

---

## 2. La capa de consulta detrás de las pantallas

### 2.1 Rutas, SDK y método de almacén

Las rutas se definen en `packages/server/src/server/handlers/observability-shared.ts:974` (`NEW_ROUTE_DEFS`) y `observability-new-endpoints.ts`; todas piden el permiso `observability:read` (o `:write`/`:delete`). Los métodos del cliente están en `client-sdks/client-js/src/client.ts:1338-1685`. Los mismos nombres existen en el almacén `observability` (`packages/core/src/storage/domains/observability/base.ts`). Los hooks de React que usa Studio están en `client-sdks/react/src/hooks/{metrics,traces,logs,scores,feedback,datasets,experiments}`.

**Trazas y spans** (`docs/src/content/en/reference/observability/tracing/advanced-queries.mdx:11-18`):

| Operación | SDK | Ruta | Notas |
| - | - | - | - |
| Listar trazas | `queryTraces()` | `POST /observability/traces/query` | Predicado recursivo `where` sobre la raíz y cláusulas `spans.some`/`spans.none`; paginación por cursor (keyset), por páginas numeradas o por sondeo delta; `orderBy` de un elemento (`advanced-queries.mdx:65-117`, `:601-614`) |
| Listar spans | `querySpans()` | `POST /observability/spans/query` | Solo keyset |
| Agregar trazas | `aggregateTraces()` | `POST /observability/traces/aggregate` | `groupBy`, `interval`, `measures`, `having`, `orderBy`, `limit`; máximo 365 días |
| Agregar spans | `aggregateSpans()` | `POST /observability/spans/aggregate` | Igual, con dimensiones propias |
| Descubrir campos y valores | `getTraceQueryFields()`, `getTraceQueryValues()` | `POST /observability/traces/query/fields`, `.../values` | Autocompletado sin escanear payloads (`advanced-queries.mdx:1179-1296`) |
| Hilos | `queryThreads` (ruta) | `POST /observability/threads/query` | Filas por thread con primera/última traza y previews (`observability-shared.ts:991-1000`) |
| Listado clásico | `listTraces()`, `listTracesLight()`, `getTrace()`, `getTraceLight()`, `getSpan()`, `getTraceTrajectory()`, `listBranches()`, `getBranch()` | `GET /observability/traces`, `.../light`, `.../:traceId`, `.../:traceId/light`, `.../:traceId/spans/:spanId`, `.../:traceId/trajectory`, `GET /observability/branches` | `observability.ts:123-415`; `client.ts:1338-1471` |

Parámetros relevantes:
- **Filtros** (predicados): campos de traza (ids, nombre, tipo, entorno, estado, outcome, stopReason, `metadata.<clave>`, tiempos, tags) y de span (nombre, tipo, modelo, proveedor, estado, entidad y versión de entidad, error), con `eq`, `ne`, `in`, `notIn`, `lt/lte/gt/gte`, `exists`, `includes`, `matches` y `hasAllTokens` (`advanced-queries.mdx:102-117`).
- **Límites del planificador**: anidamiento 12, 100 nodos, 8 cláusulas de spans, 100 valores por `in`, `page.limit` 1000, cuerpo 256 KiB (`advanced-queries.mdx:398-416`).
- **Dimensiones de agregación de trazas**: tipo y nombre de entidad, entorno, estado, servicio, executionSource, threadId, resourceId, userId, sessionId, organizationId, experimentId, nombre y tipo del span raíz, entityId, outcome, stopReason y `metadata.<clave>` (`:854-868`). Para spans se añaden entidad padre y raíz, `model` y `provider` (`:1105-1121`).
- **Medidas**: `count`, `countDistinct.<campo>`, `duration.{avg,min,max,p50,p90,p95,p99}`, `timeToFirstChunk.*`, `timeToFirstToken.*`, `errorCount`, `errorRate`, `tokens.{input,output,total,reasoning,cached}.{sum,avg}`, `cost.{sum,avg}` (`:869-893`). Con medidas de coste cada fila lleva un objeto `cost` con `coverage` (fracción de trazas totalmente tarificadas) y `unit` (`:894-909`). Los cubos temporales se alinean a UTC, los vacíos se omiten (`:991-1013`).
- **Respuesta de listas**: traza ligera con previews de input/output/error, ids de contexto, estado, tiempos hasta el primer chunk/token, outcome (`:539-581`).

**Métricas** (`docs/src/content/en/reference/observability/metrics/queries.mdx`):

| Método | Parámetros | Devuelve | Ruta |
| - | - | - | - |
| `getMetricAggregate` | `name[]`, `aggregation` (`sum`, `avg`, `min`, `max`, `count`, `count_distinct`, `last`), `distinctColumn`, `filters`, `comparePeriod` (`previous_period`, `previous_day`, `previous_week`) | `value`, `previousValue`, `changePercent`, `estimatedCost`, `costUnit`, coste previo y variación | `POST /observability/metrics/aggregate` (`:136-180`) |
| `getMetricBreakdown` | lo anterior más `groupBy[]`, `limit` (hasta 1000), `orderDirection` | `groups[{dimensions,value,estimatedCost,costUnit}]` | `.../breakdown` (`:182-221`) |
| `getMetricTimeSeries` | lo anterior más `interval` (`1m`, `5m`, `15m`, `1h`, `1d`) y `groupBy` opcional | `series[{name,costUnit,points}]` | `.../timeseries` (`:223-265`) |
| `getMetricPercentiles` | un `name`, `percentiles[]` entre 0 y 1, `interval` | una serie por percentil | `.../percentiles` (`:267-302`) |
| `listMetrics` (solo almacén y HTTP) | `filters`, `pagination` (máx. 100 por página), `orderBy`, o modo `delta` con `after` | registros crudos con ids de traza/span, contexto, coste y labels | `GET /observability/metrics` (`:304-407`) |
| Descubrimiento | `getMetricNames`, `getMetricLabelKeys`, `getMetricLabelValues`, `getEntityTypes`, `getEntityNames`, `getServiceNames`, `getEnvironments`, `getTags` | listas | `GET /observability/discovery/*` (`:409-457`) |

Filtros compartidos: rango de tiempo con extremos inclusivos/exclusivos, ids de traza (hasta 1000), de span, de experimento, tipo/nombre/versión de entidad (también padre y raíz), userId, organizationId, serviceName, environment, resourceId, runId, sessionId, threadId, requestId, executionSource, tags, nombre de métrica, provider, model, costUnit y `labels` exactos (`queries.mdx:99-131`). `count_distinct` admite columnas como entityName, model, threadId, resourceId (`:72-89`).

**Métricas automáticas**: duración de agentes, herramientas, workflows, generaciones de modelo y procesadores (`mastra_agent_duration_ms`, `mastra_tool_duration_ms`, `mastra_workflow_duration_ms`, `mastra_model_duration_ms`, `mastra_processor_duration_ms`), con etiqueta `status`; tokens totales de entrada/salida y desgloses (texto, caché de lectura/escritura, audio, imagen, razonamiento); coste estimado a partir de tokens, proveedor y modelo (`docs/src/content/en/reference/observability/metrics/automatic-metrics.mdx:22-80`). Las métricas propias se consultan por el nombre dado a `emit()` (`docs/src/content/en/docs/observability/metrics/overview.mdx:199`). Mastra descarta etiquetas de cardinalidad ilimitada (ids de traza, span, run, request, usuario, recurso, sesión, thread y UUIDs) (`overview.mdx:187-191`).

**Scores y feedback**: rutas análogas `.../scores/{aggregate,breakdown,timeseries,percentiles}` y `.../feedback/...` (`observability-new-endpoints.ts:1294-1418`, `:1438-1733`), con la CLI y el MCP describiendo `scorerId`/`feedbackType` como selector (`docs/src/content/en/reference/cli/mastra.mdx:2395-2405`; `docs/src/content/en/reference/server/builtin-mcp-tools.mdx:108-111`). Existe además la ruta clásica `/scores/*` (`packages/server/src/server/handlers/scores.ts:184-340`), que es la que usa la pantalla de un scorer.

**Logs**: `GET /observability/logs`, SDK `listLogsVNext` con `filters.level`, paginación y `orderBy` (`docs/src/content/en/docs/observability/logging.mdx:169-185`; `observability-new-endpoints.ts:1259-1291`; `client.ts:1508`). El esquema de filtros de logs admite los campos comunes más `level` y el obsoleto `source` (`packages/_internal-core/src/storage/domains/observability/logs.ts:109-123`); solo ordena por `timestamp` (`:133`).

**Capacidades**: `GET /observability/capabilities` y `getObservabilityCapabilities()` informan del tipo de almacén y de unos treinta indicadores (`metrics`, `logs`, `traceQuery`, `traceAggregate`, `spanQuery`, `spanAggregate`, `threadQuery`, `deltaPolling`, `feedback`, `traceRetentionDays`, `traceQueryTokenSearch`, etc.) (`observability-shared.ts:690-745`; `observability-new-endpoints.ts:1994-2020`; tabla en `advanced-queries.mdx:36-63`). Studio decide qué mostrar con ellas (`aggregate-gates.ts:37-79`).

### 2.2 Qué se calcula y cómo

- **En tiempo de consulta**: todas las agregaciones y percentiles se calculan al consultar sobre eventos almacenados. ClickHouse usa `quantiles(...)` sobre los eventos de métrica (`stores/clickhouse/src/storage/domains/observability/v-next/metrics.ts:695-697`) y `quantileDeterministic` para duraciones de traza (`.../trace-aggregate.test.ts` del mismo directorio, líneas 90-95); DuckDB usa `quantile_cont` (`stores/duckdb/src/storage/domains/observability/trace-aggregate.ts:271-280`). Los percentiles pueden ser aproximados según el almacén (`advanced-queries.mdx:873`). La latencia de Studio se obtiene de `getMetricPercentiles` sobre `mastra_{agent,workflow,tool}_duration_ms` con percentiles 0,5, 0,95 y 0,99 (`client-sdks/react/src/hooks/metrics/use-metrics-latency.ts:20-45`).
- **Precalculado en la ingesta**: la duración, los tokens y el coste estimado se derivan del span al terminar y se guardan en cada evento de métrica (`docs/src/content/en/reference/observability/metrics/automatic-metrics.mdx:12-18`, `:60-80`; campo `estimatedCost` en `queries.mdx:399`). Las medidas de coste de trazas suman esos eventos al consultar (`advanced-queries.mdx:894-908`).
- **Vistas materializadas** (solo ClickHouse vNext): listados de raíces y ramas de traza, deltas para sondeo y valores de descubrimiento se mantienen como vistas materializadas (`stores/clickhouse/src/storage/domains/observability/v-next/ddl.ts:311`, `:420`, `:479`, `:525`, `:1166`, `:1198`). No hay agregados precalculados de métricas en ese esquema; no se pudo confirmar lo mismo para Postgres vNext.
- **Por qué dos formas de contar errores**: un span de herramienta puede fallar mientras la traza termina con éxito, por eso trazas y spans tienen `errorRate` distinto (`docs/src/content/en/docs/mastra-platform/observability/alerts.mdx`, sección "Choose what to watch").

### 2.3 Escritura asociada

Rutas que modifican datos ya almacenados: `POST /observability/traces/score` (lanza un scorer sobre trazas en segundo plano; `observability.ts:444-483`), `POST /observability/traces/delete` (borra trazas con cascada a spans, scores, feedback, métricas y logs; `:420-440`), `POST/PUT/DELETE/PATCH /observability/feedback...` y `DELETE /observability/scores` (`docs/src/content/en/reference/observability/feedback.mdx:644-656`).

### Tabla de funcionalidades (sección 2)

| Funcionalidad | Qué permite | Dónde está (path:line) |
| - | - | - |
| Consulta estructurada de trazas y spans | Buscar por predicados sobre raíz y spans relacionados, con paginación keyset/numerada/delta | `docs/src/content/en/reference/observability/tracing/advanced-queries.mdx:11-18`, `:65-117`, `:601-614`; `client-sdks/client-js/src/client.ts:1385-1441` |
| Agregación de trazas y spans | Conteos, errores, percentiles de duración, tokens y coste, agrupados y por cubos de tiempo | `advanced-queries.mdx:854-1013`, `:1059-1160` |
| Consulta de métricas | Aggregate, breakdown, timeseries y percentiles con comparación de periodo | `docs/src/content/en/reference/observability/metrics/queries.mdx:136-302` |
| Registros crudos de métricas | Lista paginada y sondeo delta | `queries.mdx:304-407` |
| Descubrimiento | Nombres de métrica, labels, entidades, servicios, entornos, tags, campos y valores de consulta | `queries.mdx:409-457`; `advanced-queries.mdx:1179-1296`; `observability-new-endpoints.ts:1850-1990` |
| Capacidades del almacén | Saber qué APIs soporta el backend | `packages/server/src/server/handlers/observability-shared.ts:690-745`; `observability-new-endpoints.ts:1994` |
| Listados clásicos de trazas, ramas y trayectoria | Lista ligera, traza ligera, span completo, pasos ordenados (trajectory) | `packages/server/src/server/handlers/observability.ts:123-415` |
| Consulta de logs | Filtro por nivel, ids de correlación, entidad y tiempo | `packages/_internal-core/src/storage/domains/observability/logs.ts:109-139`; `docs/src/content/en/docs/observability/logging.mdx:169-185` |
| Analítica de scores y feedback | Mismas cuatro operaciones numéricas por scorer o tipo de feedback | `observability-new-endpoints.ts:1370-1418`, `:1685-1733` |
| Borrado en cascada de trazas | Elimina spans y señales asociadas | `observability.ts:420-440` |

---

## 3. Scores, feedback, datasets y experimentos como funciones de consumo

### 3.1 Scores

- **Ver scores por traza y por span**: en el panel de traza, el botón Scores muestra el recuento y la lista (primera página, con detalle por id) (`packages/playground/src/pages/traces/traces-score-drawer.tsx:14-34`; `packages/playground/src/domains/traces/components/studio-trace-scores.tsx`; rutas `GET /observability/traces/:traceId/scores`, `.../:spanId/scores` y `.../scores/:scoreId` en `observability.ts:486-570`; métodos `listScoresByTrace`, `listScoresBySpan`, `getTraceScore` en `client.ts:1475-1483`). Un score se puede guardar como item de dataset (`packages/playground/src/domains/scores/components/studio-score-as-item-dialog.tsx`).
- **Ejecutar scorers sobre trazas guardadas**: botón "Score trace" abre un diálogo "Score trace" con los scorers registrados en el servidor y lanza el elegido sobre el span raíz (`trace-panel-header.tsx:316-380`; `packages/playground/src/domains/traces/components/studio-scorer-picker.tsx:5-12`). El servidor responde de inmediato ("Scoring started for N trace(s)") y puntúa en segundo plano (`observability.ts:444-483`). El requisito es que el scorer esté registrado en `Mastra` y haya almacenamiento (`docs/src/content/en/docs/evals/overview.mdx:153-181`, `:195-207`). También se puede puntuar un span concreto desde la pestaña del span (`packages/playground-ui/src/domains/scores/components/span-scoring.tsx`). SDK: `client.score()` (`client.ts:1499`).
- **Registrar scores a mano**: `createScore`, `deleteScores`, `saveScore` (`client.ts:1527-1535`, `:1330`; CLI `mastra api score create|list|get|delete`, `cli/mastra.mdx:2314-2341`, `:2395-2405`).
- **Consultar y analizar**: lista paginada y analítica (`aggregate`, `breakdown`, `timeseries`, `percentiles`) por `scorerId`, con `scoreSource` opcional (`builtin-mcp-tools.mdx:108-109`; `client.ts:1517-1555`).
- **Scores en la lista de trazas**: filtros por `scores.scorerId` y `scores.score` (`packages/playground-ui/src/domains/traces/trace-filters.ts:182-183`).

### 3.2 Feedback y anotaciones

- **Dejar feedback desde Studio**: la pestaña o el popover Feedback de una traza o de un span ofrece un compositor de texto "Leave feedback"; Studio lo guarda como `feedbackType: 'comment'`, `feedbackSource: 'user'` (`packages/playground-ui/src/domains/traces/components/feedback-thread/feedback-composer.tsx:13-32`; `client-sdks/react/src/hooks/traces/use-create-feedback.tsx:72-73`). Cada ítem muestra un estado "Needs review" o "Reviewed" (el servidor asume `needs-review` por defecto), y existen acciones de borrado y de cambio de estado, ocultables por el anfitrión (`feedback-review-status-badge.tsx:4-9`; `feedback-options.ts:3-9`).
- **API/SDK**: `createFeedback`, `replaceFeedback`, `listFeedback`, `getFeedback`, `deleteFeedback` (hasta 1000 ids, idempotente), `updateFeedbackReviewStatus` y analítica numérica (`getFeedbackAggregate/Breakdown/TimeSeries/Percentiles`) (`client.ts:1564-1612`; `docs/src/content/en/docs/observability/feedback.mdx:36-52`, `:104-190`). Desde código de la aplicación: `mastra.observability.addFeedback()` (`docs/src/content/en/docs/observability/feedback.mdx:21-44`). El `traceId` de un mensaje del asistente se recupera de `content.metadata.traceId` en memoria o en el stream, con `chatRoute()` y `messageMetadata` (`docs/src/content/en/docs/observability/feedback.mdx:46-80`).
- **Filtros por feedback**: campos `feedbackType`, `feedbackSource`, `feedbackUserId`, `reviewStatus` y los de contexto compartido (`docs/src/content/en/reference/observability/feedback.mdx:644-670`); en la lista de trazas, `feedback.feedbackType`, `feedback.value` y `feedback.comment` (`trace-filters.ts:184-186`).
- **Anotaciones**: son una función de Mastra Platform (campos de anotación, anotar trazas por lotes, consultar y agregar anotaciones) accesible mediante el MCP alojado (`docs/src/content/en/docs/mastra-platform/mcp.mdx:146-154`). No hay rutas de anotaciones en `packages/server/src/server/handlers` (solo aparecen coincidencias de la palabra no relacionadas en `observability-signal-context.ts` y `responses.*`).

### 3.3 Datasets y experimentos

- **Guardar una traza como item de dataset**: botón "Add to dataset" en el panel de traza ("Add the full trace to a dataset"), con diálogo para crear el dataset al vuelo (`trace-panel-header.tsx:294-306`; `packages/playground/src/pages/traces/traces-dataset-dialog.tsx:9-33`; `packages/playground-ui/src/domains/observability/components/trace-as-dataset-item.ts`). También desde un score (ver 3.1) y desde chats.
- **Ejecutar experimentos**: desde Studio (item → "Run Experiment") o por API (`client.triggerDatasetExperiment`, `createDatasetExperiment`, `runExperimentItem`, `submitExperimentResult`, `finalizeExperiment`; `client.ts:2725-2801`). Soporta experimentos dirigidos por el llamador, que ingieren resultados externos (`docs/src/content/en/docs/evals/experiments.mdx:568-665`). CLI: `mastra api experiment list|get|run|results` y `mastra api dataset list|get|create|items` (`cli/mastra.mdx:2406-2470`).
- **Comparar**: `compareExperiments` (2 a 10 contra un baseline) (`client.ts:2816`; `datasets.ts:1408-1425`); Studio lo presenta en la página de comparación (sección 1.5).
- **Interpretar**: el estado `completed` no implica calidad; hay que mirar los scores por item (`experiments.mdx:54-77`). Eliminar un experimento borra también las trazas, scores, feedback, métricas y logs que produjo, si el almacén soporta borrado de trazas (`experiments.mdx:79-85`).
- **Revisión**: estados de revisión `needs-review`, `reviewed`, `complete` y resumen por experimento (`datasets.ts:804-820`; `client.ts:2576`).
- **Funciones asistidas por modelo**: generar items sintéticos de un dataset (no se añaden solos) y agrupar fallos de un experimento en clústeres (`datasets.ts:1634-1645`, `:1770-1790`).

### Tabla de funcionalidades (sección 3)

| Funcionalidad | Qué permite | Dónde está (path:line) |
| - | - | - |
| Scores por traza y span | Ver recuento y lista, abrir detalle | `packages/playground/src/pages/traces/traces-score-drawer.tsx:14-34`; `packages/server/src/server/handlers/observability.ts:486-570` |
| Puntuar trazas guardadas | Elegir scorer y lanzarlo sobre el span raíz, en segundo plano | `packages/playground-ui/src/domains/traces/components/trace-panel/trace-panel-header.tsx:316-380`; `observability.ts:444-483` |
| Analítica de scores | Aggregate, breakdown, timeseries, percentiles | `observability-new-endpoints.ts:1370-1418` |
| Feedback en UI | Comentar trazas y spans, estado de revisión, borrar | `packages/playground-ui/src/domains/traces/components/feedback-thread/feedback-composer.tsx:13-32`; `feedback-review-status-badge.tsx:4-9` |
| Feedback por API | Crear, reemplazar, listar, borrar, revisar, analizar | `client-sdks/client-js/src/client.ts:1564-1612`; `docs/src/content/en/reference/observability/feedback.mdx:644-670` |
| Traza a dataset | Guardar la traza completa como item | `trace-panel-header.tsx:294-306`; `packages/playground/src/pages/traces/traces-dataset-dialog.tsx:9-33` |
| Experimentos | Lanzar, seguir, listar resultados, borrar | `client.ts:2555-2801`; `docs/src/content/en/docs/evals/experiments.mdx:44-85` |
| Comparación y revisión | Comparar 2-10 experimentos; cola de revisión | `datasets.ts:804-820`, `:1408-1425`; `packages/playground/src/pages/experiments/review-queue/index.tsx:21-60` |
| Generar items y agrupar fallos con modelo | Ayudas con LLM sobre datasets y experimentos | `datasets.ts:1634-1645`, `:1770-1790` |

---

## 4. Consumo por agentes y herramientas (no por personas)

**Sí existen herramientas MCP que leen observabilidad**, en dos servidores distintos.

### 4.1 Servidor MCP integrado en el servidor de Mastra (`/api/mcp`)

- **Qué es**: un servidor MCP que cada servidor Mastra sirve en `/api/mcp`, con herramientas filtradas por los permisos de quien llama (`docs/src/content/en/reference/server/builtin-mcp-tools.mdx:1-14`).
- **Cuándo está activo**: por defecto bajo `mastra dev`, y en otros casos solo si hay `server.auth`; `server.mcp.enabled` lo fuerza o lo apaga (`docs/src/content/en/docs/server/mcp.mdx:28-36`; `packages/server/src/server/mcp/config.ts:52-71`). Los toolsets son `agents`, `workflows`, `tools`, `memory`, `observability`, `observability_analytics` y `stored_agents`, todos activos por defecto salvo que se estrechen con `?toolsets=` o `X-MCP-Toolsets` (`config.ts:8-16`, `:120-148`). Un modo `readOnly` conserva las herramientas de consulta de observabilidad porque sus rutas solo exigen `observability:read` (`docs/src/content/en/docs/server/mcp.mdx:193`).
- **Herramientas del toolset `observability`** (`builtin-mcp-tools.mdx:83-102`; `packages/server/src/server/mcp/toolsets/observability.ts:163-231`): `query_traces`, `aggregate_traces`, `query_spans`, `aggregate_spans`, `query_threads`, `get_trace_query_fields`, `get_trace_query_values`, `list_traces` (solo si el almacén no soporta consulta de trazas), `get_trace` (traza ligera paginable con `offset`), `get_span` (span completo), `get_trace_trajectory` y `list_logs` (solo si el almacén implementa logs).
- **Herramientas del toolset `observability_analytics`** (`builtin-mcp-tools.mdx:104-118`; `toolsets/observability.ts:233-282`): `list_scores`, `list_feedback`, `analyze_metrics`, `analyze_scores`, `analyze_feedback` (cada una con `op` = `aggregate`, `breakdown`, `timeseries` o `percentiles`) y `list_metric_names` (nombres, claves de label y valores de label).
- **Controles**: los resultados se limitan a unos 40 000 caracteres y piden paginar o usar `get_span` para el detalle (`docs/src/content/en/docs/server/mcp.mdx:189`; `packages/server/src/server/mcp/result-size.ts`). Los datos de observabilidad no se acotan por usuario: quien tenga `observability:read` lee las trazas, logs, scores y feedback de todos (`mcp.mdx:197`).
- **Clientes**: Claude Code, Cursor, VS Code y otros con cabecera `Authorization`; para clientes que solo aceptan una URL hay descubrimiento OAuth (`mcp.mdx:40-87`, `:240-320`).
- **Skills oficiales**: el mismo servidor sirve las Agent Skills oficiales de Mastra por la extensión de skills de MCP, para que un agente conectado trabaje con documentación actual (`mcp.mdx:217-238`; `packages/server/src/server/mcp/official-skills.generated.ts`). La skill `mastra` describe tareas de logging, trazas, métricas y uso de `mastra api` (`official-skills.generated.ts:6`).
- **Nota en el código**: un comentario menciona una "observability explorer MCP App" que llama a la ruta de capacidades como herramienta solo de aplicación (`observability-new-endpoints.ts:1996`); no se verificó qué es ni dónde está.

### 4.2 Servidor MCP de Mastra Platform (alojado)

Servidor MCP que lee la observabilidad de la organización o de un proyecto y gestiona la organización (`docs/src/content/en/docs/mastra-platform/mcp.mdx:1-12`). Toolsets `platform` y `observability`; `readonly=true` oculta las herramientas que cambian datos (`mcp.mdx:84`). Herramientas de lectura: las mismas de trazas, spans, hilos, logs, scores, feedback y métricas del apartado anterior (`mcp.mdx:104-130`), sin búsqueda de palabras en el contenido (`mcp.mdx:118`; `docs/src/content/en/docs/mastra-platform/observability/overview.mdx:222`). Herramientas con escritura: `list_dashboards`, `get_dashboard`, `create_dashboard`, `add_dashboard_widget`, `update_dashboard_widget`, `remove_dashboard_widgets`, `rename_dashboard` y las de anotaciones (`mcp.mdx:132-154`).

### 4.3 CLI `mastra api`

Entrada y salida JSON; la salida va a `stdout` envuelta en `data` y los errores a `stderr` con código de salida 1 (`docs/src/content/en/reference/cli/mastra.mdx:1611-1650`). Resolución del destino: `--url`, luego `http://localhost:4111` si hay un `mastra dev` accesible, y si no el endpoint alojado de observabilidad (US `observability.mastra.ai` o EU `observability.eu.mastra.ai`) con credenciales de plataforma (`mastra.mdx:1652-1692`). Comandos de lectura: `trace list|get|span|query|aggregate`, `span query|aggregate`, `log list`, `metric aggregate|breakdown|timeseries|percentiles|names|label-keys|label-values`, `score list|get|aggregate|breakdown|timeseries|percentiles`, `feedback list|get|aggregate|...`, `dataset list|get|items`, `experiment list|get|results` (`mastra.mdx:2079-2470`). Comandos que escriben: `score create|delete`, `feedback create|replace|review-status|delete`, `dataset create`, `experiment run`. `--schema` imprime el esquema de petición y respuesta en servidores locales; `--verbose` pide registros completos; `trace list` y `trace get` devuelven versiones ligeras por defecto (`mastra.mdx:2079-2090`, `:2207-2223`). La documentación de logging indica a los agentes que usen `npx mastra api log list '{"level":"error",...}'` en vez de abrir Studio (`docs/src/content/en/docs/observability/logging.mdx:16`). Los comandos `learning ...` consultan Trace Intelligence (beta privada; `mastra.mdx:2476-2520`).

### 4.4 SDK, hooks y HTTP

- **`@mastra/client-js`** expone todas las operaciones de la sección 2 y las de scores, feedback, datasets y experimentos (`client-sdks/client-js/src/client.ts:778-869`, `:1338-1685`, `:2296-2816`). No hay `listMetrics()` crudo en el cliente; solo en el almacén y por HTTP (`queries.mdx:54`).
- **`@mastra/react`**: hooks por dominio (`client-sdks/react/src/hooks/`), usados por Studio y reutilizables en interfaces propias.
- **HTTP**: todas las rutas `/api/observability/*`; Platform ofrece rutas equivalentes con credenciales de proyecto, y APIs propias de feedback y métricas (`docs/src/content/en/docs/mastra-platform/api.mdx:116-275`).
- **Acceso directo al almacén** dentro del proceso: `mastra.getStorage()?.getStore('observability')` y sus métodos (`queries.mdx:15-35`).

### 4.5 Un agente dentro de la aplicación lee métricas

El procesador `TokenCostControl` consulta `getMetricAggregate` del almacén de observabilidad para limitar el coste acumulado por ejecución, recurso, thread, usuario, organización o sesión en ventanas de 1 h a 365 d; si el almacén no tiene `getMetricAggregate` no se aplica (`packages/core/src/processors/processors/token-cost-control.ts:12-33`, `:197-210`, `:283`).

### 4.6 Exportadores a herramientas externas

El monorepo trae paquetes de exportadores en `observability/`: `arize`, `arthur`, `braintrust`, `datadog`, `deepeval`, `laminar`, `langfuse`, `langsmith`, `otel-exporter`, `otel-bridge`, `posthog` y `sentry`, además de `mastra` (la propia). La documentación de cada uno está en `docs/src/content/en/reference/observability/tracing/exporters/`. Los exportadores que lo soportan reenvían también el feedback (por ejemplo PostHog como eventos `$ai_feedback`) (`docs/src/content/en/docs/observability/feedback.mdx:196-198`). Para conservar el acceso desde Studio hay que mantener `MastraStorageExporter` y/o `MastraPlatformExporter` junto a los externos (`docs/src/content/en/docs/observability/overview.mdx:105-130`). Con `MastraPlatformExporter` se pueden consultar los datos desde la web de Platform sin desplegar Studio (`docs/src/content/en/docs/mastra-platform/observability/overview.mdx:104`).

### 4.7 Importar desde otros sistemas

`mastra traces import` mueve el historial de Langfuse a un proyecto de Platform con ejecución en seco, reanudación y verificación (`docs/src/content/en/docs/mastra-platform/observability/import-traces.mdx:1-25`).

### Tabla de funcionalidades (sección 4)

| Funcionalidad | Qué permite | Dónde está (path:line) |
| - | - | - |
| MCP integrado, toolset `observability` | Consultar y agregar trazas/spans/hilos, leer traza ligera, span completo, trayectoria y logs | `docs/src/content/en/reference/server/builtin-mcp-tools.mdx:83-102`; `packages/server/src/server/mcp/toolsets/observability.ts:163-231` |
| MCP integrado, toolset `observability_analytics` | Listar scores y feedback; analizar métricas, scores y feedback; descubrir métricas | `builtin-mcp-tools.mdx:104-118`; `toolsets/observability.ts:233-282` |
| Activación y permisos del MCP | Por defecto en dev o con auth; `observability:read`; sin acotar por usuario | `packages/server/src/server/mcp/config.ts:52-71`; `docs/src/content/en/docs/server/mcp.mdx:28-36`, `:197` |
| Skills oficiales vía MCP | El agente carga guías actualizadas de Mastra | `docs/src/content/en/docs/server/mcp.mdx:217-238` |
| MCP de Platform | Lectura de observabilidad de organización/proyecto, y edición de dashboards y anotaciones | `docs/src/content/en/docs/mastra-platform/mcp.mdx:84-154` |
| CLI `mastra api` | Trazas, spans, logs, métricas, scores, feedback, datasets, experimentos desde terminal o scripts | `docs/src/content/en/reference/cli/mastra.mdx:1611-1692`, `:2079-2470` |
| SDK `@mastra/client-js` | Todas las operaciones por método tipado | `client-sdks/client-js/src/client.ts:1338-1685` |
| Hooks `@mastra/react` | Mismos datos para interfaces propias | `client-sdks/react/src/hooks/` |
| `TokenCostControl` | Procesador que consulta el coste acumulado y bloquea al superar un límite | `packages/core/src/processors/processors/token-cost-control.ts:197-210`, `:283` |
| Exportadores externos | Enviar trazas y feedback a Langfuse, Datadog, PostHog, etc. | `observability/` (carpetas por proveedor); `docs/src/content/en/docs/observability/feedback.mdx:196-198` |
| Importación de trazas | Traer historial de Langfuse a Platform | `docs/src/content/en/docs/mastra-platform/observability/import-traces.mdx:1-25` |

---

## 5. Límites

### 5.1 Dependencia del backend de almacenamiento

| Capacidad | Requiere | Fuente |
| - | - | - |
| Trazas (listado, detalle, filtros básicos) | Cualquier almacén de observabilidad: ClickHouse, Postgres, MSSQL, MongoDB, Oracle, LibSQL, DuckDB | `docs/src/content/en/docs/observability/integrations/exporters/mastra-storage.mdx:180-190` |
| Métricas, logs, scores y feedback persistidos | DuckDB, `ClickhouseStoreVNext`, `PostgresStoreVNext` con el dominio de observabilidad activado, o memoria (se pierde al reiniciar); Spanner solo con `disableMetrics: false` | `docs/src/content/en/docs/observability/overview.mdx:177-188`; `docs/src/content/en/docs/observability/metrics/overview.mdx:28-38` |
| Almacenes que solo guardan trazas y descartan el resto con un aviso | LibSQL, `PostgresStore`, `ClickhouseStore`, MSSQL, MongoDB | `overview.mdx:186`; `metrics/overview.mdx:38` |
| Consulta avanzada de trazas, metadata como columnas, filtros por tags y metadata | Almacén con `trace-query` (por ejemplo DuckDB) | `docs/src/content/en/docs/studio/observability.mdx:93-95`; `advanced-queries.mdx:36-63` |
| Diseño `unified` de Metrics | `traceAggregate` y `spanAggregate` | `packages/playground-ui/src/domains/metrics/lib/aggregate-gates.ts:87-92` |
| Sondeo delta | Almacén con soporte; si no, error de operación no soportada | `queries.mdx:340`; `advanced-queries.mdx:601-614` |
| Almacenes sin dominio de observabilidad | Convex, DynamoDB, D1, Durable Objects, Upstash, LanceDB (usar almacenamiento compuesto) | `mastra-storage.mdx:204-214` |
| Con `insert-only` solo se persisten spans completados | Una traza no se ve hasta que termina su raíz; no hay filtro `running` | `mastra-storage.mdx:192-196` |
| Capacidades específicas de cada backend | Etiquetadas por indicadores (`spanQueryModelFields`, `traceQueryOutcomeFields`, `aggregateTimeToFirstMeasures`, etc.) | `advanced-queries.mdx:36-63`; `observability-shared.ts:690-745` |

El esquema base de almacén lanza errores `*_NOT_IMPLEMENTED` en listados, analítica y descubrimiento, de modo que el dominio puede existir sin soportar consultas de métricas (`queries.mdx:461-465`).

### 5.2 Retención y limpieza

- **Código abierto**: la retención es opt-in, por tabla y por antigüedad (`retention: { observability: { spans: { maxAge: '7d' } } }`) y se aplica llamando a `storage.prune()` desde un planificador propio; Mastra no lo ejecuta (`docs/src/content/en/reference/storage/retention.mdx:10`, `:47-70`). Sin configuración, los datos se guardan para siempre. `prune()` actúa sobre spans (todos los adaptadores listados), y sobre métricas, logs, scores y feedback solo en los almacenes vNext y DuckDB (`retention.mdx:18-32`, `:140-152`). ClickHouse usa TTL nativo por señal (`retention.mdx:32`; `stores/clickhouse/src/storage/domains/observability/v-next/ddl.ts:1443-1460`).
- **Borrado puntual**: `POST /observability/traces/delete` (cascada), `deleteFeedback` y `DELETE /observability/scores`. En ClickHouse el borrado ligero oculta filas sin garantizar su eliminación física; hace falta un periodo de retención para purgarlas (`docs/src/content/en/docs/observability/feedback.mdx:147-157`).
- **Límites de consulta**: las agregaciones aceptan como máximo 365 días de rango; trazas y spans sin máximo, pero toda petición exige rango de tiempo; el planificador rechaza predicados que superen los límites de la sección 2 (`advanced-queries.mdx:20-30`, `:398-416`). Las consultas consideran solo trazas y spans completados (`:1298`).
- **Retención visible para la interfaz**: la capacidad `traceRetentionDays` permite al selector de fechas bloquear rangos sin datos; "undefined" en todos los almacenes de código abierto (`packages/playground-ui/src/domains/metrics/lib/aggregate-gates.ts:96-106`; `observability-shared.ts:721-722`).

### 5.3 Qué es de Mastra Platform (alojado)

| Funcionalidad | Evidencia | Fuente |
| - | - | - |
| Retención de seis meses para todas las trazas alojadas | Documentada | `docs/src/content/en/docs/mastra-platform/observability/overview.mdx:162` |
| Consulta con `projectId` y agrupación por proyecto, cabecera `X-Mastra-Project-Id`, endpoints por región (US/EU) | Documentada; el Breakdown lleva la pestaña "Projects" solo en páginas multiproyecto | `overview.mdx:152-162`; `packages/playground-ui/src/domains/metrics/lib/breakdown-requests.ts:12-20` |
| Búsqueda de palabras en input, output y error de spans (`hasAllTokens`) | Documentada; condicionada a las capacidades `*TokenSearch` | `overview.mdx:164-224`; `advanced-queries.mdx:367-396` |
| Dashboards personalizados (tráfico, spans, scores, métricas propias; fórmulas; hasta 20 widgets; comparar con el periodo previo; compartidos con la organización) | Documentada; en el clon existen el esquema (`packages/core/src/storage/domains/studio/dashboards/dashboard.ts`) y los componentes (`packages/playground-ui/src/domains/dashboards/`), pero ninguna ruta de servidor ni ruta en `App.tsx` los monta | `docs/src/content/en/docs/mastra-platform/observability/dashboards.mdx:7-96` |
| Alertas de observabilidad (cada 5 minutos, destinos Slack, correo, PagerDuty; plan Starter o superior) | Documentada | `docs/src/content/en/docs/mastra-platform/observability/alerts.mdx:24-29` |
| Anotaciones sobre trazas y spans | Documentada; solo en el MCP alojado | `docs/src/content/en/docs/mastra-platform/mcp.mdx:146-154` |
| Vistas guardadas de filtros y columnas | Existe el código de interfaz y el esquema (límite 16 KiB), pero Studio no monta el proveedor de vistas | `packages/playground-ui/src/domains/observability/saved-views/use-hosted-saved-views.ts:13-14`; `saved-views-settings.ts:1-14` |
| Trace Intelligence (metas, resultados, comportamientos y sentimiento por traza; temas; flujo Sankey) | Beta privada; requiere Platform, entra en el menú "Intelligence" solo con `MASTRA_SIGNALS_UI === 'true'` y marca `isOnMastraPlatform`; carpeta `ee` con licencia empresarial propia | `docs/src/content/en/docs/mastra-platform/observability/trace-intelligence.mdx:6-17`; `packages/playground/src/lib/nav/nav-items.tsx:41-50`; `packages/playground/src/App.tsx:313-316`; `ee/LICENSE:1-7` |
| Importación de trazas | Documentada | `import-traces.mdx:1-25` |
| MCP alojado | Documentado | `docs/src/content/en/docs/mastra-platform/mcp.mdx:1-154` |

En Studio, cuando se ejecuta sobre Platform, la comprobación de soporte de métricas se salta porque las lecturas pasan por un servicio de consulta alojado (`packages/playground/src/domains/configuration/hooks/use-observability-storage-capabilities.ts:14-28`). Las métricas propias (custom) se consultan por API en cualquier backend compatible, pero la documentación indica que solo pueden verse en la interfaz de Platform, no en Studio (`docs/src/content/en/docs/observability/metrics/overview.mdx:197`).

### 5.4 Otras condiciones

- Datasets y experimentos (incluidas la comparación y la cola de revisión) y el editor de agente dependen de la función `datasets` del núcleo (`packages/playground/src/App.tsx:171`, `:467-510`; `packages/playground/src/domains/agents/agent-layout.tsx:66-68`).
- Las rutas exigen permisos `observability:read`, `:write` y `:delete` cuando hay autorización activa (`docs/src/content/en/reference/observability/metrics/queries.mdx:459`; `docs/src/content/en/reference/observability/feedback.mdx:644-656`).
- Contexto multitenant: el servidor lee un `organizationId` fiable del contexto de petición y fija cursores a ese alcance (`advanced-queries.mdx:1165-1178`).

---

## Sin verificar

1. **"observability explorer MCP App"**: solo hay un comentario en `packages/server/src/server/handlers/observability-new-endpoints.ts:1996`; no encontré su código ni documentación.
2. **Pantallas exclusivas de Platform**: la interfaz alojada no está en el clon. Su existencia se deduce de la documentación y de marcas como `isOnMastraPlatform`; el detalle visual de dashboards, alertas y Trace Intelligence no se pudo contrastar con código.
3. **Vistas guardadas**: existe `SavedViewsProvider` en `playground-ui` pero no lo monta ningún archivo de `packages/playground/src`; no confirmé si algún otro anfitrión lo usa ni si hay rutas de servidor en esta versión.
4. **Discrepancia sobre el diseño de Metrics**: la documentación de Studio describe una fila superior con ejecuciones totales, coste, tokens y rendimiento medio de scorers (`docs/src/content/en/docs/studio/observability.mdx:77`). El código actual, en el diseño `unified`, muestra Breakdown más cuatro gráficos y no incluye tarjeta de scores; solo el diseño `legacy` la tiene. No verifiqué si los KPI se renderizan en otro componente.
5. **Discrepancia sobre Logs**: la documentación afirma "full-text search across message content and entity names, including trace IDs" (`studio/observability.mdx:105`). En el código revisado el esquema de filtros de logs no incluye un campo de texto o mensaje (`packages/_internal-core/src/storage/domains/observability/logs.ts:109-123`) y la barra de logs no tiene cuadro de búsqueda (`packages/playground-ui/src/domains/logs/log-filters.ts`, `logs-toolbar.tsx`). No lo ejecuté.
6. **Pestaña "Evaluate" de agente** y gestión de scorers desde ahí (`docs/src/content/en/docs/evals/overview.mdx:204`): solo documentación; no revisé el código de esa pestaña.
7. **Contenido exacto de las páginas Spans y Threads**: se confirmó su existencia, las columnas disponibles y las consultas (`querySpans`, `queryThreads`), pero no se leyó cada componente de esas páginas.
8. **CLI de score y feedback**: los nombres y ejemplos salen de `docs/src/content/en/reference/cli/mastra.mdx`; no contrasté todos los comandos con los metadatos generados en `packages/cli/src/commands/api/route-metadata.generated.ts`.
9. **Postgres vNext y el resto de backends**: sus capacidades concretas (qué indicadores devuelve cada almacén, si precalcula agregados) se toman de la documentación; solo revisé en código ClickHouse vNext y DuckDB, y de forma parcial.
10. **Retención de métricas, logs, scores y feedback en DuckDB y Postgres**: según la tabla de `retention.mdx`; no leí la implementación de `prune()`.
11. **Cálculo "tiempo de consulta" en todos los backends**: confirmado para ClickHouse (`quantiles`) y DuckDB (`quantile_cont`); para memoria, Postgres y Spanner se asume por la API común, sin leer su implementación.
12. **Ninguna pantalla se ejecutó**: todo lo descrito de Studio proviene de la lectura del código y de la documentación, no de ver la aplicación.
