# Evaluaciones en Mastra

**Commit citado por este archivo: `55a9d8f2` (hash completo `55a9d8f212c7986d98ac788e3544e4eb197c0ac8`, rama `main`, clon completo con índice de grafo de código en `D:\dev\reference\mastra`).** Las secciones 1 a R8 se redactaron antes sobre el commit `a7e6614c` (clon superficial) y se revisaron contra `55a9d8f2`: un `diff` recursivo de los directorios que cito (`packages/core/src/datasets`, `evals`, `storage`, `mastra/hooks.ts`, `packages/evals/src`, `packages/server/src/server`, `packages/playground` y `playground-ui`, `client-sdks/react/src/hooks`, `packages/cli/src/commands/datasets`, `docs/.../docs/evals`, `docs/.../guides`, `docs/.../reference`) (más `stores/libsql`, `stores/pg`, `stores/duckdb`, `observability/mastra` y `client-sdks/client-js`) solo difiere en archivos de `knowledge`, en JSON generados de capacidades de modelos y en dos archivos generados de tipos y rutas, todos ajenos a evaluaciones; por tanto **los números de línea de las secciones antiguas siguen siendo válidos en `55a9d8f2`**. Lo que cambió son afirmaciones que el recorrido por el grafo desmintió o matizó; están corregidas en su sitio y marcadas con "(corregido en la revisión sobre `55a9d8f2`)". El recorrido nuevo está en la última sección, "Recorrido por el grafo de código".

Alcance: qué se puede hacer con las evaluaciones de Mastra (scorers, datasets, experimentos, ejecución en CI) y cómo están construidas. No se repite lo que ya recoge la sección 3 de `Cómo se consumen los datos de observabilidad en Mastra.md` (superficie de Studio/API/CLI de scores, feedback, datasets y experimentos); aquí se profundiza en el modelo y en el código. Fuentes: clon de `mastra-ai/mastra`, rama `main`, commit `55a9d8f2` (antes `a7e6614c`, ver arriba), leído sin ejecutar nada. Las rutas son relativas a la raíz del clon. La documentación se cita por su archivo fuente `docs/src/content/en/...mdx`, que corresponde a la URL `https://mastra.ai/...` sin el prefijo `docs/src/content/en/` y sin `.mdx` (por ejemplo `docs/evals/experiments` es `https://mastra.ai/docs/evals/experiments`). Las 13 páginas del apartado evals y de las guías que cito respondieron 200 en mastra.ai, y cuatro frases que contrasté en vivo coinciden con el fuente del repositorio. Las afirmaciones de código llevan `archivo:línea`.

## Resumen

1. **Un scorer es una canalización de cuatro pasos** (`preprocess`, `analyze`, `generateScore` obligatorio, `generateReason`), y cada paso es una función o un "prompt object" que llama a un modelo juez. Devuelve `score` numérico y, opcionalmente, `reason`; el juez solo se invoca si algún paso es un prompt object (`docs/evals/custom-scorers.mdx:12-67`). Los scorers de la carpeta `code/` no tienen juez; los de `llm/` sí, y su aritmética final es código (secciones 1 y 7).
2. **Tres modos de puntuar**: en vivo (adjunto a agente o paso de workflow, con muestreo determinista por traza), sobre trazas guardadas (a posteriori, sin ground truth) y en experimentos sobre un dataset (con `groundTruth` del item). Cada uno deja filas de score con `source` distinto (sección 2).
3. **Un experimento ejecuta cada item del dataset contra un objetivo** (agente, controlador de agente, workflow, scorer, una función `task` en línea, o resultados que aporta quien llama) y guarda una fila por `(experimento, item, attempt)` más las filas de score (sección 4).
4. **La comparación pública devuelve salidas y scores por item y experimento, no deltas**. El método público llama, una vez por contendiente, a la función de más bajo nivel que calcula media, tasa de aprobados, delta y "regresión" por scorer, pero solo conserva los scores por item (ya promediados por intento) y descarta el resto; ninguna ruta, CLI ni hook que encontré expone esas estadísticas. Studio calcula sus propios deltas en el cliente (sección 4, discrepancia 1; corregido en la revisión sobre `55a9d8f2`: antes decía que el manager "no la usa").
5. **Sin ground truth se puede ejecutar todo**: `groundTruth` es opcional en el item y en `runEvals`; los scorers que lo exigen lanzan error o puntúan 0, y el resto lo ignora. Hay además `notScorable()` para saltarse una ejecución sin gastar juez ni guardar score (sección 5).
6. **No hay soporte de varianza**: ni semillas, ni desviación típica, ni "repetir N veces" en el ejecutor nativo. Sí existen las piezas para hacerlo a mano: `attempt` por item y agrupación `experimentSetId/comparisonId/variantId/trialIndex` en el experimento; la comparación promedia los intentos de un item (sección 6).
7. **Equivalencia de salidas**: no hay un concepto general. Hay scorers concretos: coincidencia exacta/Dice (`checks`), similitud de texto entre entrada y salida, y `answer-similarity`, un juez que descompone salida y ground truth en unidades y clasifica cada una como `exact`, `semantic`, `partial` o `missing` (sección 7).
8. **Revisión humana**: cada resultado de experimento tiene `status` (`needs-review`, `reviewed`, `complete`), `tags` y `comment`; el feedback sobre trazas vive aparte y no se convierte solo en score ni en dataset (sección 8).

---

## 1. Anatomía de un scorer

### 1.1 Qué es y qué pasos tiene

- Un scorer es una "prueba automática" que evalúa la salida de un agente con métodos basados en modelo, en reglas o estadísticos, y devuelve un número, normalmente entre 0 y 1 (`docs/evals/overview.mdx:13`; `docs/evals/overview.mdx:17` aclara que mide una sola salida).
- Se crea con `createScorer({ id, description, judge?, type?, prepareRun? })` y se encadenan los pasos (`docs/evals/custom-scorers.mdx:43-63`).
- Los cuatro pasos (`docs/evals/custom-scorers.mdx:12-19`; tipos en `packages/core/src/evals/base.ts:324`):
  1. `preprocess` (opcional): preparar o transformar entrada y salida.
  2. `analyze` (opcional): análisis que alimenta la decisión.
  3. `generateScore` (obligatorio): convierte el análisis en número. El runtime lo comprueba y lanza error si falta (`base.ts:1045-1051`).
  4. `generateReason` (opcional): explicación legible.
- Cada paso recibe `({ run, results })`; `generateReason` recibe además `score` (`custom-scorers.mdx:129`, `:171`, `:221`, `:244`). El resultado de cada paso queda en `results.<paso>StepResult` (`custom-scorers.mdx:39`, `:165`, `:215`).

### 1.2 Qué recibe (`run`)

- Campos del `run` de un scorer (`packages/core/src/evals/base.ts:205-262`): `input`, `output`, `groundTruth` ("expected label/reference value for judged or supervised evaluations", `:206-207`), `expectedTrajectory`, `requestContext`, `requestContextKeys`, `scoreSource` (vivo, traza o experimento), `targetScope`, `targetEntityType`, `targetTraceId`, `targetSpanId`, `targetCorrelationContext`, `targetMetadata`.
- `prepareRun` y la utilidad `filterRun()` recortan lo que ve el scorer antes de la canalización: tipos de parte, nombres de herramienta, número máximo de mensajes recordados, y `dropGroundTruth`/`dropRequestContext`/`dropExpectedTrajectory` (`docs/evals/custom-scorers.mdx:280-312`). Los mensajes de sistema nunca se filtran (`:337-339`).

### 1.3 Qué devuelve

- `score`, `reason` (su tipo se infiere del paso `generateReason`; sin ese paso no hay `reason`), los resultados de cada paso, los prompts usados (`preprocessPrompt`, `analyzePrompt`, `generateScorePrompt`, `generateReasonPrompt`), un resultado `notScorable` cuando procede y un registro `judge` con las llamadas al modelo (`docs/reference/evals/mastra-scorer.mdx`, bloque de propiedades hasta la línea ~147 y `:151-226`).
- El registro `judge` guarda por ejecución: `prompt`, `judgeModelId`, `judgeProvider`, `attemptCount`, `modelCallCount`, `durationMs`, `output`, `usage` (tokens de entrada, salida, razonamiento, caché) y `cost?: { amount, unit, source }` (`mastra-scorer.mdx:151-199`, cost en `:168-172`).
- Un fallo de paso rechaza la promesa `.run()` con `ScorerRunError`, que expone las etapas completadas (`mastra-scorer.mdx:229-236`).
- Un paso de tipo prompt object en `generateScore` pide al juez `{ score: number }` y Mastra reenvía el número "sin recortarlo ni normalizarlo": el prompt es lo único que define la escala (`custom-scorers.mdx:381-397`).

### 1.4 Cómo se escribe uno propio

- Función (determinista) o prompt object (juez): `description` + `createPrompt` y, en `preprocess`/`analyze`, un `outputSchema` (Standard JSON Schema; el ejemplo usa Zod) (`custom-scorers.mdx:23-41`, `:146-163`, `:193-213`, `:236`).
- Se pueden mezclar en un mismo scorer: "use a function for preprocessing data and an LLM for analyzing quality" (`custom-scorers.mdx:41`). Si todos los pasos son funciones, "el juez nunca se llama y no hay salida de juez" (`:67`).
- Ejemplo mínimo con juez y puntuación por código: `analyze` devuelve `{ hasSources, sources }` y `generateScore` lo convierte en 1 o 0 (`custom-scorers.mdx:73-108`). Ejemplo completo con las cuatro etapas y razón generada por modelo: `:410-495`.
- `.run({ input, output, ... })` permite ejecutarlo a mano (`custom-scorers.mdx:565-572`).
- `createClassifierScorer` es una fábrica adicional para clasificadores (`packages/core/src/evals/classifier-scorer.ts:170-220`, `docs/reference/evals/create-classifier-scorer.mdx`).

### 1.5 Cuáles son código y cuáles usan modelo como juez

Hecho comprobado en el código:

- **Sin juez (código determinista)**, carpeta `packages/evals/src/scorers/code/` (`code/index.ts:1-8`; ningún archivo no-test contiene `judge:`, `createPrompt` ni `model:`): `completeness`, `textual-difference`, `keyword-coverage`, `content-similarity`, `tone` (`tone-consistency`), `tool-call-accuracy` (versión código), `trajectory` (versión código) y `checks`. Los `checks` son `includes`, `excludes`, `equals`, `matches`, `similarity`, `calledTool`, `didNotCall`, `toolOrder`, `maxToolCalls`, `usedNoTools`, `noToolErrors`, descritos como "zero-LLM micro-scorers" (`docs/evals/built-in-scorers.mdx:60-74`; `docs/evals/quick-checks.mdx:10`).
- **Con juez (modelo)**, carpeta `packages/evals/src/scorers/llm/` (`llm/index.ts:1-16`; los 16 archivos de índice declaran `judge:`): `answer-relevancy`, `answer-similarity`, `faithfulness`, `bias`, `hallucination`, `toxicity`, `tool-call-accuracy` (versión LLM), `context-relevance`, `context-precision`, `context-recall`, `multi-turn-judge`, `noise-sensitivity`, `prompt-alignment`, `rubric`, `summarization`, `trajectory` (versión LLM).
- Los scorers con juez mezclan modelo y código. Ejemplo `answer-relevancy`: `preprocess` (modelo) extrae afirmaciones, `analyze` (modelo) marca cada una como yes/no/unsure, `generateScore` es código (`yes` cuenta 1, `unsure` cuenta `uncertaintyWeight`, se divide por el total y se redondea a dos decimales) y `generateReason` es modelo (`packages/evals/src/scorers/llm/answer-relevancy/index.ts:32-106`).
- Los nombres públicos de la documentación no distinguen siempre la variante: `tool-call-accuracy` y `trajectory-accuracy` existen en las dos familias; las referencias `docs/reference/evals/tool-call-accuracy.mdx:22` y `trajectory-accuracy.mdx:218` dicen "no LLM calls" para la variante de código.
- La documentación enumera el catálogo con rangos (`0-1`, "higher is better" o "lower is better" para `hallucination`, `toxicity`, `bias`) en `docs/evals/built-in-scorers.mdx:16-58`.

---

## 2. Puntuación en vivo, sobre trazas y en experimentos

### 2.1 En vivo (adjunto a agente o paso)

- En sus palabras: las evaluaciones en vivo "allow you to automatically score AI outputs in real-time as your agents and workflows operate. Instead of running evaluations manually or in batches, scorers run asynchronously alongside your AI systems, providing continuous quality monitoring" (`docs/evals/overview.mdx:43`).
- Se configuran en `scorers: { nombre: { scorer, sampling, filter } }` del `Agent` o del `createStep` (`overview.mdx:49-101`). Cada scorer de un paso recibe la entrada y la salida de ese paso (`overview.mdx:70`).
- Se ejecuta en segundo plano sin bloquear la respuesta (`overview.mdx:108`).
- **Muestreo** (`sampling: { type: 'ratio', rate }`, 0 a 1): determinista por traza; la decisión sale del id de traza, no de un azar, y si no hay traza sale del id de ejecución; si el muestreo de trazas rechazó la traza, el scorer se salta la ejecución (`overview.mdx:112-122`). En código: sha256 del id → número en [0,1) comparado con `rate` (`packages/core/src/evals/hooks.ts:18-21`, `:98-110`). Sin configuración de muestreo, o con `type: 'none'`, se puntúa siempre (`hooks.ts:94-96`); un tipo desconocido no puntúa (`hooks.ts:113-118`).
- **Filtro de elegibilidad** (`filter`): predicado JSON sobre `requestContext.*`, `entity.*`, `entityType`, `source`, `threadId`, `resourceId`, `projectId`; se evalúa antes del muestreo, de modo que `rate` solo afecta a lo que cumple el filtro (`overview.mdx:124-149`; `hooks.ts:62-70`). Los filtros no ven la entrada ni la salida; para eso se usa `notScorable()` (`overview.mdx:149`).
- Las filas de score en vivo llevan `source: 'LIVE'` (`packages/core/src/agent/agent.ts:8758`; `packages/core/src/workflows/handlers/step.ts:912`).

### 2.2 Sobre trazas guardadas (a posteriori)

- En sus palabras: "In addition to live evaluations, you can use scorers to evaluate historical traces from your agent interactions and workflows. This is particularly useful for analyzing past performance or debugging issues, or alternatively running batch evaluations" (`overview.mdx:183-187`). Requiere observabilidad configurada y el scorer registrado en `Mastra` (`overview.mdx:189-207`).
- Se lanza desde Studio, por traza o por span (`overview.mdx:213`) o por API (`scoreTraces({ scorerId, targets, mastra })`, `packages/core/src/evals/scoreTraces/scoreTraces.ts:4-14`, ejecutado como workflow interno `__batch-scoring-traces`).
- En código, el scorer recibe la traza reconstruida como entrada de agente (mensajes de entrada, mensajes de sistema del span LLM principal y mensajes recordados; exige que el span raíz tenga salida) y **no recibe `groundTruth`** (`packages/core/src/evals/scoreTraces/utils.ts:336-361`; `scoreTracesWorkflow.ts:210-250` no pasa `groundTruth`). Usa `scoreSource: 'trace'` en el evento de observabilidad y `source: 'TEST'` en la fila heredada (`scoreTracesWorkflow.ts:227-231`, `:304`).
- Un lote comparte `batchId`; cada score conserva su `runId` (`packages/core/src/evals/types.ts:205-208`).

### 2.3 En experimentos sobre un dataset

- En sus palabras: un experimento "runs every item in a dataset through a target (an agent, a workflow, or a scorer) and then optionally scores the outputs", y por defecto los resultados se guardan para "compare runs across different prompts, models, or code changes" (`docs/evals/experiments.mdx:15`). La guía los presenta como el paso "Evaluate" de un bucle: curar casos, evaluar y diagnosticar/mejorar (`docs/guides/build-an-eval-loop.mdx:39-66`).
- Los scorers del experimento se aplican después de ejecutar el objetivo en cada item y reciben `groundTruth`, `expectedTrajectory` y `scoreSource: 'experiment'` (`packages/core/src/datasets/experiment/scorer.ts:529-542`).

### 2.4 Cuarta vía: `runEvals` para CI

- `runEvals({ data, target, scorers, gates, ... })` procesa casos en memoria (no un dataset guardado) y devuelve `scores` (media por scorer) y `summary.totalItems` (`docs/evals/running-in-ci.mdx:10-72`). Con `gates` (deben promediar 1.0) y umbrales (`threshold` mínimo/máximo) añade un `verdict`: `passed`, `scored` o `failed` (`docs/evals/gates-and-verdicts.mdx:44-52`, `:91-100`). La integración con Vitest (`expectEvals(...).toPass(0.8)`, `expectEval`, `toHaveVerdict`) está en `docs/evals/vitest-integration.mdx:38-118`.
- El documento aclara que estos criterios pertenecen a `runEvals()`: el estado y los recuentos de un experimento de dataset "remain execution results" (`experiments.mdx:77`).

---

## 3. Forma de un item de dataset

### 3.1 Campos

Del esquema de almacenamiento (`packages/core/src/storage/constants.ts:617-637`) y del tipo (`packages/core/src/storage/types.ts:2755-2775`):

| Campo | Qué es | Fuente |
| - | - | - |
| `id`, `datasetId`, `datasetVersion` | Identidad; la clave primaria compuesta es `(id, datasetVersion)` | `constants.ts:617-620`, `:1128` |
| `externalId` | Identidad lógica definida por quien llama, inmutable | `types.ts:2757-2758` |
| `input` | Entrada (obligatoria, JSON) | `constants.ts:626` |
| `groundTruth` | Salida esperada o rúbrica; opcional (`nullable: true`) | `constants.ts:627` |
| `expectedTrajectory` | Secuencia de pasos esperada para scorers de trayectoria | `constants.ts:631` |
| `requestContext` | Contexto de petición con el que ejecutar | `constants.ts:628` |
| `metadata` | Metadatos libres, visibles en los hooks (`item.metadata`) | `constants.ts:629`; `experiments.mdx:388` |
| `source` | Procedencia: `csv`, `json`, `trace`, `llm`, `experiment-result` o `candidate-screener`, con `referenceId` | `types.ts:2720-2723` |
| `toolMocks`, `unmockedToolPolicy` | Simulacros de herramientas por item (solo objetivo agente) | `constants.ts:632-633`; `experiments.mdx:409-428` |
| `scorerIds` | Scorers propios del item (`[]` desactiva, `null` hereda) | `constants.ts:634`; `experiments.mdx:249-283` |
| `validTo`, `isDeleted` | Marcas del versionado | `constants.ts:624-625` |

- El dataset puede imponer esquemas a `input` y `groundTruth` (Standard JSON Schema: Zod, Valibot, ArkType) y rechaza en la inserción los items que no encajan (`docs/evals/datasets.mdx:80-101`). En la columna del dataset también hay `requestContextSchema`, `tags`, `targetType`, `targetIds` y `scorerIds` (`constants.ts:596-615`).
- La guía usa una rúbrica como `groundTruth`: `{ must: [...], mustNot: [...] }`, "describe the required meaning rather than exact wording" (`docs/guides/build-an-eval-loop.mdx:104-109`, `:113-162`).
- Importación masiva desde CSV o JSON en Studio, con asignación de columnas (`datasets.mdx:61`); inserción con `addItem`/`addItems`; `externalId` hace idempotente la sincronización (`experiments.mdx:605-607`).

### 3.2 Versionado

- Añadir, actualizar o borrar items sube la versión del dataset; las mutaciones normales usan SCD-2 (Slowly Changing Dimension tipo 2); borrar oculta el item pero conserva su contenido histórico (`datasets.mdx:196-211`, `:221`, `:254`).
- `purgeItem()` redacta el contenido en todo el historial sin crear versión; no se puede deshacer (`datasets.mdx:211-221`).
- Se puede leer una versión pasada (`listItems({ version })`), listar versiones, ver el historial de un item y comparar dos versiones en Studio con un diff (`datasets.mdx:63`, `:256-286`).
- Un experimento fija la versión al crearse (`experiments.mdx:725-735`, `:673`).
- También existe un artefacto de instantánea con digest SHA-256 (`createDatasetSnapshot`, `parseDatasetSnapshot`; `datasets.mdx:143-194`; `packages/core/src/datasets/snapshot.ts`).

### 3.3 Crear un item desde una traza guardada y qué se copia

- La guía lo describe así: "Open the trace's menu and select **Add full trace to dataset**", elegir dataset y escribir el `groundTruth` del nuevo caso (`docs/guides/build-an-eval-loop.mdx:291-336`).
- Lo que Studio precarga (`packages/playground-ui/src/domains/observability/components/trace-as-dataset-item.ts:61-79`):
  - `input`: la entrada del span raíz (si es un mensaje de usuario como señal, solo lo que el usuario envió; si es un `agent_run` con `{ messages }`, se desenvuelve) (`:25-43`).
  - `groundTruth`: la **salida** del span raíz, precargada como punto de partida editable (`:68`).
  - `expectedTrajectory`: los pasos de la trayectoria registrada, sin duración ni hijos ni metadatos (`:46-52`, `:69`).
  - `toolMocks`: simulacros derivados de las llamadas a herramientas registradas (`:66-67`).
  - `source`: `{ type: 'trace', referenceId: traceId }` (`:70`).
- Desde un score, "Save as dataset item" precarga `input` como la carga completa de `scorer.run()` (`{ input, output, groundTruth: null }`; el ground truth original del experimento no está en la fila de score, así que se omite) y `groundTruth` como `{ score, reason }` del score; la procedencia es la traza del score (`packages/playground-ui/src/domains/scores/components/score-as-dataset-item.ts:9-34`).
- Interpretación: ambos caminos copian el contenido observado y lo dejan para que una persona lo corrija; no hay una acción que copie el veredicto del feedback.

---

## 4. Experimento: qué se ejecuta, qué se guarda y cómo se compara

### 4.1 Objetivos

- `targetType` + `targetId` selecciona "an agent, agent controller, workflow, or scorer registered on your Mastra instance"; los `scorers` evalúan la salida después (`docs/evals/experiments.mdx:89`).
- Alternativa: función `task` en línea para ejecución propia (`experiments.mdx:91`, `:337`; `docs/evals/evals-with-memory.mdx:98-150`, donde `task` recibe `{ input, metadata }` y devuelve el texto). El tipo está en `packages/core/src/datasets/experiment/types.ts:160`.
- Agente: el `input` del item se pasa tal cual a `agent.generate()`; con memoria se inyecta un hilo nuevo por item y reintento (`experiments.mdx:106-126`).
- Workflow: el `input` es el `inputData` de `run.start()` (`experiments.mdx:169`).
- Scorer como objetivo: el runner llama `scorer.run(item.input)`, de modo que el `input` del item debe traer la carga completa que el scorer espera; el `groundTruth` de nivel superior es el resultado esperado del juez y no se pasa al scorer objetivo (`experiments.mdx:173-199`). Sirve "to evaluate the judge itself" (`experiments.mdx:15`).
- Dirigido por quien llama: crear el experimento (`createExperiment`) y, o bien llamar `runExperimentItem` por item para que Mastra ejecute objetivo y scorers, o bien ejecutar todo fuera y volcar resultados con `submitExperimentResult`; ambos terminan con `finalizeExperiment`, escriben en las mismas tablas y funcionan con las vistas de Studio (`experiments.mdx:568-575`). Un experimento creado con objetivo rechaza `submitExperimentResult` (`experiments.mdx:648`).
- Opciones de ejecución: concurrencia (por defecto 5), tiempo máximo por item, reintentos con retroceso exponencial, `AbortSignal`, fijar versión, persistencia por dominio (`experiments.mdx:677-735`, `:303-325`), ganchos `beforeAll/beforeEach/afterEach/afterAll` (`:360-407`), simulacros de herramientas (`:409-507`), modo asíncrono y duradero (`:509-566`).
- Los scorers de un experimento se eligen con precedencia, sin mezclar: opción `scorers` del experimento, luego `scorerIds` del item, luego `scorerIds` del dataset, luego ninguno (`experiments.mdx:258-265`).

### 4.2 Qué se guarda por item

- Fila de resultado (`mastra_experiment_results`): `experimentId`, `itemId`, `itemDatasetVersion`, `input`, `output`, `groundTruth`, `metadata`, `error`, `startedAt`, `completedAt`, `retryCount`, `attempt`, `traceId`, `status`, `tags`, `comment`, `toolMockReport` (`packages/core/src/storage/constants.ts:681-704`). La clave natural es `(experimentId, itemId, attempt)` y los reintentos convergen en una sola fila (`experiments.mdx:554`, `:670`; `packages/core/src/datasets/experiment/item.ts:81-97`).
- Filas de score por scorer (tabla de scores), con `runId = id del experimento`, `entityId = id del item`, `source: 'TEST'`, `reason`, `input`, `output` y `traceId` (`packages/core/src/datasets/experiment/scorer.ts:381-410`). Solo se guardan scores de ejecuciones correctas con score no nulo (`scorer.ts:381`).
- Id de la fila de score (corregido en la revisión sobre `55a9d8f2`; antes decía que era determinista en todos los caminos): el formato `expscore:<experimento>:<item>:<attempt>:<scorer>` (`scorer.ts:307-314`) solo se aplica cuando quien llama pasa `stableScoreKey`, y eso ocurre en `executeExperimentItem` (`item.ts:206-209`, vía `runExperimentItem` y el workflow duradero) y en `submitExperimentResult` (`dataset.ts:1109`). El ejecutor nativo `runExperiment` llama a `runScorersForItem` sin ese argumento (`experiment/index.ts:639-653`), así que ahí no se pasa id estable y el almacén asigna uno (en LibSQL, `saveScore` usa el id suministrado o un UUID, `stores/libsql/src/storage/domains/scores/index.ts:290-292`).
- Cada score se escribe dos veces: en la tabla heredada de scores (`scorer.ts:383-404`) y como evento de observabilidad con `mastra.observability.addScore` dentro de `scorer.run()` (`packages/core/src/evals/base.ts:1221-1259`), con `scoreSource: 'experiment'`, `experimentId` en el contexto de correlación y `metadata.hasGroundTruth`; `persistence.scores: 'none'` desactiva las dos (`scorer.ts:541` pasa `_internal.emitObservabilityScore: persistScores`).
- La fila de resultado la escribe el ejecutor nativo con `addExperimentResult` (INSERT, `experiment/index.ts:679`) y los caminos dirigidos por quien llama con `upsertExperimentResult` (`item.ts:213-231`, `dataset.ts:1080`).
- Si un scorer falla, el resultado del item lleva `score: null` y `error`; el experimento no falla (`scorer.ts:422-433`, `:573-601`). El resumen devuelto incluye por item: `itemId`, `input`, `output`, `groundTruth`, `error`, tiempos, `retryCount` y `scores[{ scorerId, scorerName, score, reason, error }]` (`docs/reference/datasets/startExperiment.mdx:278-360`).
- Fila de experimento (`mastra_experiments`): `datasetId`, `datasetVersion`, `targetType`, `targetId`, `scorerIds`, `scorerVersions` (versiones fijadas de scorers almacenados), `status`, `totalItems`, `succeededCount`, `failedCount`, `skippedCount`, `startedAt`, `completedAt`, `agentVersion`, `provenance`, y las cuatro dimensiones de agrupación (`constants.ts:647-679`).
- `completed` solo describe la ejecución, no la calidad: "A `completed` experiment can contain execution errors, and `failedCount: 0` doesn't mean every answer meets your quality requirements" (`experiments.mdx:56`); un promedio "can hide individual failures" (`experiments.mdx:62`, `:75`).
- Borrar un experimento borra también trazas, scores, feedback, métricas y logs que generó, si el almacén soporta borrar trazas (`experiments.mdx:83`).

### 4.3 Comparación contra una línea base

Hecho, método público (`DatasetsManager.compareExperiments`, `packages/core/src/datasets/manager.ts:296-402`):

- Acepta de 2 a 10 ids (la ruta lo restringe, `docs/reference/datasets/compareExperiments.mdx:128`) y un `baselineId` opcional (por defecto el primero); lanza `COMPARE_INVALID_INPUT` si hay menos de 2 ids distintos o la línea base no está en la lista (`manager.ts:302-321`).
- Compara cada contendiente por pares con la línea base llamando a la función de nivel inferior `compareExperiments` (importada como `compareExperimentsInternal`, `manager.ts:9`, llamada en `:345`), y fusiona los pares para que cada item tenga una entrada por experimento, o `null` si ese experimento no ejecutó el item (`manager.ts:289-294`, `:342-399`). De cada par solo usa `items[].scoresA` y `scoresB` (`manager.ts:368-375`): `scorers`, `hasRegression`, `warnings` y `versionMismatch` se calculan y se descartan (corregido en la revisión sobre `55a9d8f2`). Como esos scores salen de la función inferior, ya vienen promediados por intento (`compare.ts:229-245`); en cambio `output`, `input` y `groundTruth` salen de una sola fila de resultado por item, indexada por `itemId`, de modo que con varios `attempt` gana la última de la lista (`manager.ts:355-360`).
- Quién llama al método público (grafo de llamadas y búsqueda de texto): la ruta `POST /datasets/:datasetId/compare` (`packages/server/src/server/handlers/datasets.ts:1408-1428`), `client.compareExperiments` y el hook `useCompareExperiments` (`client-sdks/react/src/hooks/datasets/use-compare-experiments.ts:16-30`), el subcomando `mastra datasets experiments compare <ids...> [--baseline]`, que imprime el JSON (`packages/cli/src/commands/datasets/datasets.ts:249-259`), Studio (`packages/playground/src/domains/experiments/components/comparison/studio-experiments-comparison.tsx:35` y `studio-compare-metrics-menu.tsx:20`), la subclase de plataforma (`packages/platform/src/datasets/platform-datasets.ts:220`) y una plantilla de ejemplo (`templates/template-organization-intelligence/src/mastra/evaluation/reports.ts:22`).
- Devuelve `{ baselineId, items: [{ itemId, input, groundTruth, results: { [experimentId]: { output, scores: { [scorerId]: number | null } } | null } }] }` (`manager.ts:378-401`; `compareExperiments.mdx:64-124`). La descripción de la ruta es "item by item against a baseline experiment" (`packages/server/src/server/handlers/datasets.ts:1418`).

Hecho, función de nivel inferior `compareExperiments(mastra, { experimentIdA, experimentIdB, thresholds })` (`packages/core/src/datasets/experiment/analytics/compare.ts:55-206`), exportada desde `@mastra/core/datasets` (`packages/core/package.json:215`; `datasets/index.ts:1`; `experiment/index.ts:103`) y no documentada en `docs/`. Su único llamador fuera de pruebas es el método público (`manager.ts:345`); ninguna ruta del servidor, subcomando de CLI ni hook la devuelve tal cual, así que las estadísticas por scorer solo son accesibles importándola desde `@mastra/core/datasets`:

- Por scorer calcula `ScorerStats` (`aggregate.ts:37-83`): `avgScore` (media de scores no nulos), `errorRate`/`errorCount` (scores nulos sobre el total), `passRate`/`passCount` (scores `>=` umbral de aprobado 0,5 sobre los puntuados), `scoreCount`, `totalItems` (`compare.ts:30`, `:153-155`).
- `delta = avgScore(B) - avgScore(A)` y `regressed` si el delta cae por debajo de `-threshold` (o sube por encima en `lower-is-better`); la tolerancia por defecto es 0 (`compare.ts:22-25`, `:157-159`; `aggregate.ts:101-114`). `hasRegression` es verdadero si algún scorer regresó (`compare.ts:140-163`).
- Por item devuelve `inBothExperiments`, `scoresA` y `scoresB` por scorer (`compare.ts:173-188`); solo "solapan" los items presentes en ambos (`:121-127`).
- Avisa (`warnings`) si las versiones de dataset difieren, si un experimento no tiene resultados o si no hay items en común (`compare.ts:88-127`).
- Si un item tiene varios `attempt`, promedia sus scores para que "items with more attempts do not get extra weight" (`compare.ts:229-245`).

Hecho, lo que Studio calcula en el cliente (`packages/playground-ui/src/domains/experiments/components/comparison/`):

- Por item y columna: delta de cada scorer contra la línea base, delta de duración, de coste, de tokens y de puntuación media (`build-comparison-rows.ts:33-47`; `score-delta.tsx:5-35` muestra la diferencia con signo y flecha, y en porcentaje si hay línea base distinta de cero).
- Por columna: media de scores de todos los scorers, duración media, recuento de errores y, por scorer, media y delta contra la línea base (`experiments-comparison-summary.tsx:58-96`).
- Coste y "judge cost" por columna, solo si el almacén de observabilidad sirve métricas (`experiments-comparison-summary.tsx:14-31`; `comparison-side-summary.tsx:45`, `:126-145`).

Discrepancia 1 (documentación frente a código): la referencia dice que `compareExperiments` produce "per-item and per-scorer comparisons" (`docs/reference/datasets/compareExperiments.mdx:3`, `:12`), pero el resultado del método público no contiene comparación por scorer (sin medias, delta ni regresión); eso solo lo produce la función inferior, que el manager invoca pero cuyo resultado por scorer descarta (`manager.ts:368-375`).

---

## 5. Items sin salida esperada

- El dataset admite items solo con `input`: `groundTruth` es nullable en el almacén (`constants.ts:627`) y la documentación lo muestra (`docs/evals/experiments.mdx:252-255`). En `runEvals`, `groundTruth` es opcional (`docs/evals/running-in-ci.mdx:18`; `docs/reference/evals/run-evals.mdx:164`).
- Un experimento corre sin ground truth: el runner pasa `groundTruth: item.groundTruth` (que será `undefined`) al scorer (`packages/core/src/datasets/experiment/scorer.ts:532`). Sin scorers tampoco hay problema: la cuarta opción de precedencia es "No scorers" (`experiments.mdx:263`) y el experimento solo guarda las salidas (el modo "sin ningún scorer" se muestra en la guía: "No scorer is required for this manual comparison", `build-an-eval-loop.mdx:267`).
- Qué hacen los scorers:
  - Independientes del ground truth: los `checks` (comparan con su argumento), los scorers con juez que usan solo entrada y salida (`answer-relevancy`, `toxicity`, `bias`, `prompt-alignment`...) y `content-similarity`/`textual-difference` (comparan entrada con salida, sección 7).
  - Dependientes: `answer-similarity` lanza `Answer Similarity Scorer requires ground truth to be provided` por defecto; con `requireGroundTruth: false` puntúa 0 (`packages/evals/src/scorers/llm/answer-similarity/index.ts:92-100`, `:157-160`, `:187-189`; `docs/reference/evals/answer-similarity.mdx:88`).
  - El scorer de usuario decide: la guía valida el `groundTruth` con Zod y falla con error en lugar de emitir un juicio arbitrario (`build-an-eval-loop.mdx:193`, `:200-205`, `:231`).
- `notScorable()`: un paso de función puede declarar que la ejecución no tiene nada que evaluar; se saltan los pasos restantes, "no judge model call is spent, no score is stored, and the run is left out of that scorer's aggregates" (`packages/core/src/evals/not-scorable.ts:34-40`; `custom-scorers.mdx:343-377`). Gates y umbrales excluyen esos resultados del promedio (`gates-and-verdicts.mdx:56`, `:93`).
- El scorer no ve la salida "esperada" de la ejecución original salvo que alguien la ponga en `groundTruth`; al guardar una traza como item, Studio la precarga como `groundTruth` (sección 3.3).

---

## 6. Variación entre ejecuciones

Hecho:

- La documentación parte de que el modelo varía: "AI outputs are non-deterministic, they can vary with the same input" (`docs/evals/overview.mdx:11`) y "LLMs are stochastic: the same input can produce different answers" (`docs/guides/build-an-eval-loop.mdx:11`). Su respuesta es medir sobre un dataset y comparar, no repetir.
- El ejecutor nativo ejecuta **cada item una vez** por experimento (`attempt` por defecto 0, `item.ts:97`); `maxRetries` reintenta solo ante fallo y los reintentos sobrescriben la misma fila (`experiments.mdx:691-704`; `item.ts:207-216`).
- Pruebas repetidas deliberadas: `attempt` "separates deliberate trials from retries"; para registrar ensayos repetidos de un item como filas distintas se envía `attempt: 0`, `attempt: 1`... (`experiments.mdx:672`; `docs/reference/datasets/runExperimentItem.mdx:59`; `submitExperimentResult.mdx:54`).
- Agrupación de ensayos: `grouping` con `experimentSetId` (estudio), `comparisonId` (comparación controlada), `variantId` (alternativa, por ejemplo `baseline`/`candidate`) y `trialIndex` (repetición base cero); "Mastra does not enforce uniqueness", la responsabilidad es de quien llama (`packages/core/src/storage/types.ts:3094-3135`). Se asigna al crear el experimento (`packages/core/src/datasets/dataset.ts:466-479`) y se puede filtrar al listar (`packages/core/src/storage/domains/experiments/inmemory.ts:131-141`). La referencia lo documenta en `createExperiment` (`docs/reference/datasets/createExperiment.mdx:96-100`); la referencia de `startExperiment` no lo lista aunque el código lo acepta (`datasets/experiment/types.ts:272-273`).
- Al comparar, los varios `attempt` de un item se promedian (`compare.ts:229-245`).

No encontrado (ver sección final): semillas, desviación típica o varianza, intervalo de confianza, una opción "repetir N veces" en `startExperiment` o `runEvals`, ni lectura de varianza en Studio. Una búsqueda de `seed`, `variance`, `stddev`, `repetitions`, `nondetermin` en `docs/src/content/en/docs/evals`, `reference/datasets` y `reference/evals/run-evals.mdx` no devolvió nada, y tampoco `variance`/`stddev` en `packages/core/src/datasets` ni `evals`.

---

## 7. Decidir que dos salidas son "la misma"

Hecho: no hay una noción general de equivalencia entre ejecuciones ni entre salidas de dos experimentos. Lo que hay:

- **Emparejado de items**: dos experimentos se alinean por el id del item del dataset (`compare.ts:121-123`, `:215`; `manager.ts:378-399`); el score de un item se localiza por `entityId = itemId` (`compare.ts:215`). Con `externalId` se enlazan casos externos con items de Mastra (`experiments.mdx:605-617`).
- **Coincidencia literal**: `checks.equals` (ignora mayúsculas por defecto), `checks.includes`, `checks.matches` (regex) (`docs/evals/quick-checks.mdx:49-55`).
- **Similitud de cadenas**: `checks.similarity(esperado)` usa el coeficiente de Dice con un umbral por defecto de 0,7 (`packages/evals/src/scorers/code/checks/index.ts:143-164`; `docs/evals/built-in-scorers.mdx:68`).
- **Similitud entre entrada y salida (no entre dos salidas)**: `content-similarity` (comparación de cadenas) y `textual-difference` (razón de secuencia, cambios y confianza) comparan `run.input` con `run.output` (`packages/evals/src/scorers/code/content-similarity/index.ts:37-63`; `textual-difference/index.ts:118-152`). La referencia lo presenta como "two strings" (`docs/reference/evals/content-similarity.mdx:10`, `textual-difference.mdx:10`).
- **Equivalencia semántica con juez**: `answer-similarity` extrae "unidades semánticas" de la salida y del ground truth y clasifica cada unidad del ground truth con `matchType` `exact | semantic | partial | missing`, más `extraInOutput` y `contradictions` (`packages/evals/src/scorers/llm/answer-similarity/index.ts:41-66`); la puntuación suma `1 + exactMatchBonus` por exacta, `semanticThreshold` por semántica, la mitad por parcial, resta `missingPenalty` por faltante, `contradictionPenalty` por contradicción y una penalización pequeña (máx. 0,2) por información extra, y acota a [0, 1] (`:134-188`). Se describe como pensado para "CI/CD testing scenarios where you have expected answers" (`docs/reference/evals/answer-similarity.mdx:10`).
- **Un scorer arbitrario como comparador**: con `targetType: 'scorer'` el `input` del item es la carga completa del scorer (`experiments.mdx:173-199`). Interpretación: eso permitiría pasar dos textos en la carga y puntuarlos con un juez propio; la documentación no lo plantea como caso de uso de "mismo resultado entre ejecuciones".
- Los simulacros de herramientas sí definen igualdad: argumentos "matched strictly", orden de claves ignorado, orden de arrays relevante, sin coerción (`experiments.mdx:455`), con `matchArgs: 'ignore'` para ignorar argumentos (`:461`). Es igualdad de llamadas a herramientas, no de salidas de texto.

---

## 8. Revisión humana

- **Cola de revisión de resultados de experimento**: cada resultado tiene `status` `needs-review | reviewed | complete`, `tags` y `comment` (`packages/core/src/storage/types.ts:3194`; `constants.ts:697-699`). Existe un resumen de recuentos por experimento (`packages/server/src/server/handlers/datasets.ts:804-830`) y la ruta de Studio `/experiments/review-queue` con filtros de objetivo, experimento, estado y etiqueta (`packages/playground/src/pages/experiments/review-queue/index.tsx:24-60`). En la cola, "Review queue" y "Completed" son las dos listas (`packages/playground/src/domains/review/components/dataset-review.tsx:56-59`); una persona etiqueta items y los marca `complete` mediante `updateExperimentResult` (`dataset-review.tsx:212-224`, `:246-265`). Se puede filtrar resultados por estado vía API/CLI (`docs/reference/datasets/listExperimentResults.mdx:29-32`, `:62-65`; `docs/reference/cli/mastra.mdx:1409`).
- La cola ofrece además la acción "Create Scorer" alimentada con la entrada y la salida de los items visibles (`dataset-review.tsx:106-107`). Es una propiedad opcional del componente; no verifiqué quién la activa (ver "Sin verificar").
- **Feedback sobre trazas**: registros "human-in-the-loop signals such as thumbs, ratings, comments, and corrections" asociados a trazas o spans (`docs/observability/feedback.mdx:10`). "Unlike metrics and scores, feedback is usually supplied by a person or review workflow" (`feedback.mdx:13`), con estado `needs-review`/`reviewed` y analítica numérica sobre `value` (`feedback.mdx:161`; ya cubierto en el informe anterior, sección 3.2).
- **Cómo vuelve un veredicto humano a scores o datasets**, hechos:
  - Se puede guardar una traza o un score como item de dataset y corregir el `groundTruth` a mano (sección 3.3). El caso de uso que da la guía es una traza de producción cuyo fallo se convierte en un caso nuevo con su `groundTruth` (`build-an-eval-loop.mdx:291-336`).
  - Se pueden aportar scores externos, por ejemplo de una persona o un sistema de revisión, con `submitExperimentResult({ scores: [{ scorerId, score, reason }] })`; se guardan "under the experiment" y aparecen en comparaciones junto a los scores nativos (`experiments.mdx:629-635`, `:648`).
  - `createScore` registra scores a mano por API/CLI (cubierto en el informe anterior, sección 3.1).
- No encontrado: una acción que convierta un feedback o un "aceptar/rechazar" en score o en item de dataset de forma automática (ver sección final). Interpretación: en la documentación y el código leídos la traza, el feedback y el dataset se unen por acciones manuales de una persona.

---

## 9. Almacenamiento

Todas las tablas están definidas en `packages/core/src/storage/constants.ts` (nombres en `:11`, `:32-38`; esquemas en `:154-199` y `:596-704`). La documentación dice que los scores van a `mastra_scorers` (`docs/evals/overview.mdx:151`) y que los datasets requieren un adaptador con el dominio `datasets` (`docs/evals/datasets.mdx:22`).

| Tabla | Columnas principales | Fuente |
| - | - | - |
| `mastra_scorers` (scores) | `id`, `scorerId`, `traceId`, `spanId`, `runId`, `scorer` (JSON), `score` (float), `reason`, `metadata`, `preprocessStepResult`, `analyzeStepResult`, los prompts de cada paso (`preprocessPrompt`, `analyzePrompt`, `generateScorePrompt`, `generateReasonPrompt`), `input`, `output`, `additionalContext`, `requestContext`, `entityType`, `entity`, `entityId`, `source` (`LIVE` o `TEST`), `resourceId`, `threadId`, `organizationId`, `projectId`, `batchId`, `datasetId`, `datasetItemId`, `createdAt`, `updatedAt` | `constants.ts:154-199`; `types.ts` de evals `:20`, `:170-230` |
| `mastra_datasets` | `id`, `name`, `description`, `metadata`, `inputSchema`, `groundTruthSchema`, `requestContextSchema`, `tags`, `targetType`, `targetIds`, `scorerIds`, `organizationId`, `projectId`, `version`, `createdAt`, `updatedAt` | `constants.ts:596-615` |
| `mastra_dataset_items` | `id`, `datasetId`, `datasetVersion` (clave compuesta `(id, datasetVersion)`), `externalId`, `validTo`, `isDeleted`, `input`, `groundTruth`, `requestContext`, `metadata`, `source`, `expectedTrajectory`, `toolMocks`, `unmockedToolPolicy`, `scorerIds`, `createdAt`, `updatedAt` | `constants.ts:617-637`, `:1128` |
| `mastra_dataset_versions` | `id`, `datasetId`, `version`, `createdAt` | `constants.ts:639-644` |
| `mastra_experiments` | `id`, `name`, `description`, `metadata`, `provenance`, `runnerAttestation`, `experimentSetId`, `comparisonId`, `variantId`, `trialIndex`, `datasetId`, `datasetVersion`, `targetType`, `targetId`, `scorerIds`, `scorerVersions`, `status`, `totalItems`, `succeededCount`, `failedCount`, `skippedCount`, `startedAt`, `completedAt`, `agentVersion`, `createdAt`, `updatedAt` | `constants.ts:647-679` |
| `mastra_experiment_results` | `id`, `experimentId`, `itemId`, `itemDatasetVersion`, `input`, `output`, `groundTruth`, `metadata`, `error`, `startedAt`, `completedAt`, `retryCount`, `attempt`, `traceId`, `status`, `tags`, `comment`, `toolMockReport`, `createdAt` | `constants.ts:681-704` |

Además (hechos):

- Las tablas llevan columnas de tenencia (`organizationId`, `projectId`) (`constants.ts:608-609`, `:675-676`, `:701-702`).
- Junto al almacén anterior, los scores se emiten como eventos de observabilidad con otro esquema: `scoreId`, `timestamp`, `traceId`, `spanId`, `scorerId`, `scorerName`, `scorerVersion`, `scoreSource`, `score`, `reason`, campos de contexto, `scoreTraceId` y `metadata` (`packages/_internal-core/src/storage/domains/observability/scores.ts:50-84`). El experimento marca la escritura en la tabla de scores como "Legacy score-store emission. This path is being deprecated" (`packages/core/src/datasets/experiment/scorer.ts:383`). La documentación de evals sigue nombrando `mastra_scorers` (`overview.mdx:151`).
- Los resultados de score de los caminos dirigidos por quien llama (`runExperimentItem`, `submitExperimentResult`, workflow duradero) se guardan con el id determinista del punto 4.2, de modo que reenviar una puntuación la reemplaza en los almacenes que conservan el id suministrado (`experiments.mdx:638`, `:671`); el ejecutor nativo no lo pasa (corregido en la revisión sobre `55a9d8f2`).

---

## 10. Coste

Qué dice la documentación y qué se ve en el código:

- **Scorers sin juez**: "zero-cost binary checks" (`docs/evals/quick-checks.mdx:19`), sin LLM (`quick-checks.mdx:10`); `notScorable()` evita el gasto del juez al saltar los pasos restantes (`packages/core/src/evals/not-scorable.ts:34-40`).
- **Scorers con juez**: la documentación solo señala que cuestan tokens ("LLM-based scorer (semantic, costs tokens)", `quick-checks.mdx:95`) y, en un caso, da una cifra de llamadas: "Each evaluation makes three model calls. `maxQuestions` bounds the coverage half of the work" (`docs/reference/evals/summarization.mdx:201-205`). El resto de páginas de scorers no incluyen una sección de coste (búsqueda de `cost`, `token`, `price`, `expensive` en `docs/evals` y `reference/evals` sin otros resultados relevantes). Cada paso con prompt object es una llamada, y `generateReason` con prompt object es otra (por ejemplo, `answer-relevancy` hace tres: `answer-relevancy/index.ts:48-106`).
- **Cómo se informa** (por ejecución de scorer): el registro `judge` guarda `usage` (tokens de entrada, salida, razonamiento, en caché y de creación de caché), `attemptCount`, `modelCallCount`, `durationMs` y, cuando existe, `cost { amount, unit, source }` (`docs/reference/evals/mastra-scorer.mdx:151-199`). Matiz comprobado en `55a9d8f2`: en `packages/core/src/evals` el tipo y el esquema de `cost` existen (`base.ts:347-351`, `:522-527`) pero no encontré ningún código que lo rellene; los tokens sí se acumulan desde el agente juez (`base.ts:601-609`, `:1619`, `:1744`, `:1771`), y el coste estimado que ve Studio sale de las métricas de observabilidad (sección "Recorrido", punto 6). Las funciones no crean entradas `judge`, y el uso pertenece al modelo juez, no al agente evaluado (`mastra-scorer.mdx:224`). Para el agregado la referencia remite a las métricas: "Use Mastra metrics to query aggregate usage, latency, and estimated cost across scorer runs" (`mastra-scorer.mdx:226`).
- **Atribución al experimento**: las llamadas del juez heredan el `experimentId` en los metadatos del span de scorer, y esa atribución existe para que "its cost counts toward" el experimento (`packages/core/src/evals/base.ts:1094-1098`).
- **En Studio**: la comparación muestra "coste", "Judge cost" (estimado, solo si las unidades coinciden con la línea base para calcular el delta) y tokens por experimento, y la lista de experimentos muestra uso; ambos solo si el almacén de observabilidad sirve métricas (`comparison-side-summary.tsx:45`, `:126-145`; `experiments-comparison-summary.tsx:14-31`; `packages/playground/src/pages/experiments/index.tsx:76`, `:90`).
- **Orientación de uso en la guía**: usar un juez de otro modelo y otro proveedor y mantenerlo fijo al comparar (`build-an-eval-loop.mdx:187-189`); comparar "cost and latency" entre modelos a mano (`build-an-eval-loop.mdx:267`).
- El resumen que devuelve `startExperiment` no incluye coste ni tokens (`docs/reference/datasets/startExperiment.mdx:224-360`).

---

## Tabla de funcionalidades

| Funcionalidad | Qué permite | Fuente |
| - | - | - |
| `createScorer` con cuatro pasos | Scorers propios con pasos de función o de juez, razón y resultados intermedios | `docs/evals/custom-scorers.mdx:12-67`; `packages/core/src/evals/base.ts:324` |
| Scorers de código (`checks`, `completeness`, `textual-difference`...) | Comprobaciones deterministas sin gasto de modelo | `packages/evals/src/scorers/code/index.ts:1-8`; `docs/evals/quick-checks.mdx:10` |
| Scorers con juez (`answer-relevancy`, `faithfulness`, `answer-similarity`, `rubric`...) | Evaluación semántica con modelo; aritmética final en código | `packages/evals/src/scorers/llm/index.ts:1-16`; `answer-relevancy/index.ts:32-106` |
| Puntuación en vivo con muestreo y filtro | Puntuar una fracción reproducible del tráfico, por segmento | `docs/evals/overview.mdx:43-149`; `packages/core/src/evals/hooks.ts:62-118` |
| Puntuación de trazas guardadas | Aplicar un scorer a trazas o spans pasados, sin ground truth | `overview.mdx:183-213`; `packages/core/src/evals/scoreTraces/scoreTracesWorkflow.ts:210-250` |
| `notScorable()` | Saltarse una ejecución sin gasto de juez ni score guardado | `custom-scorers.mdx:343-377`; `packages/core/src/evals/not-scorable.ts:34-40` |
| Datasets versionados con esquemas | Casos con `input`, `groundTruth`, tray., simulacros; historial SCD-2 | `docs/evals/datasets.mdx:80-101`, `:196-286`; `constants.ts:617-637` |
| Item desde traza o score | Precargar `input`, salida como `groundTruth`, trayectoria, simulacros y procedencia | `trace-as-dataset-item.ts:61-79`; `score-as-dataset-item.ts:9-34` |
| Experimento con objetivo agente/workflow/scorer/`task` | Ejecutar cada item y puntuar, con concurrencia, reintentos, ganchos | `docs/evals/experiments.mdx:15`, `:87-199`, `:677-735` |
| Experimento dirigido por quien llama | Orquestar fuera y volcar resultados idempotentes por `(experimento, item, attempt)` | `experiments.mdx:568-675` |
| Experimento duradero y asíncrono | Ejecución en segundo plano o como workflow duradero | `experiments.mdx:509-566` |
| Agrupación y `attempt` | Etiquetar variantes y ensayos repetidos; promediar intentos al comparar | `types.ts:3094-3135`; `experiments.mdx:672`; `compare.ts:229-245` |
| `compareExperiments` (público) | Salida y scores por item y experimento contra una línea base | `manager.ts:296-402`; `docs/reference/datasets/compareExperiments.mdx` |
| `compareExperiments` (inferior) | Media, tasa de aprobados, delta y regresión por scorer; solo accesible importándola, el método público la usa para los scores por item | `analytics/compare.ts:55-206`; `analytics/aggregate.ts:37-114`; `manager.ts:345` |
| Comparación en Studio | Deltas por item, scorer, duración, coste y tokens | `comparison/build-comparison-rows.ts:33-47`; `experiments-comparison-summary.tsx:58-96` |
| `runEvals` con gates, umbrales y veredicto | Evaluación en CI con `passed`/`scored`/`failed` | `docs/evals/gates-and-verdicts.mdx:44-100`; `docs/evals/running-in-ci.mdx` |
| Integración con Vitest | `expectEvals`, `expectEval`, matchers y reporter | `docs/evals/vitest-integration.mdx:18-118` |
| Cola de revisión de resultados | Estado, etiquetas y comentario por resultado; resumen por experimento | `types.ts:3194`; `server/handlers/datasets.ts:804-830`; `review-queue/index.tsx` |
| Scores externos en experimentos | Volcar puntuaciones humanas o de otro sistema con razón | `experiments.mdx:629-635` |
| Registro `judge` por scorer | Tokens, intentos, duración y coste estimado por llamada de juez | `docs/reference/evals/mastra-scorer.mdx:151-226` |
| Simulacros de herramientas | Hacer determinista un agente con herramientas con efectos | `experiments.mdx:409-507` |

---

## Discrepancias entre documentación y código

1. **`compareExperiments` por scorer**: ver sección 4.3. La referencia promete comparación por scorer (`compareExperiments.mdx:3`, `:12`); el método público devuelve solo salidas y scores por item y experimento (`manager.ts:401`). La estadística por scorer existe en una función exportada pero no documentada (`analytics/compare.ts`) que el método público invoca y cuyo resultado por scorer descarta (`manager.ts:345`, `:366-376`).
2. **Referencia de `startExperiment` incompleta**: no lista `task`, `grouping`, `requestContext` ni `durable` (nombres de parámetros en `docs/reference/datasets/startExperiment.mdx:79-220`), mientras que `docs/evals/experiments.mdx:91`, `:337`, `:545-551` usan `task` y `durable`, y el tipo lo acepta (`datasets/experiment/types.ts:160`, `:272-273`). Es una omisión, no una contradicción.
3. **Almacén de scores**: la documentación dice que los resultados van a `mastra_scorers` (`overview.mdx:151`); el código marca esa vía como heredada en los experimentos y define además un registro de score de observabilidad (`scorer.ts:383`; `observability/scores.ts:50-84`). No es contradicción literal; es una coexistencia que la documentación de evals no explica.

---

## No encontrado

- **Varianza entre ejecuciones** (punto 6): semillas, desviación típica, varianza, intervalos, "repetir N veces" en el ejecutor nativo, y lectura de varianza en Studio. Solo existen `attempt`, `grouping.trialIndex` y el promedio de intentos al comparar.
- **Equivalencia general de salidas entre dos ejecuciones** (punto 7): no hay un comparador "esta salida equivale a esa" entre experimentos; solo scorers concretos (sección 7).
- **Conversión automática de feedback o de decisiones humanas en scores o items** (punto 8): no hay en la documentación de evals ni en el código leído una ruta que lo haga sin acción manual.
- **Sección de coste dedicada a scorers con juez** (punto 10): no existe en `docs/evals`; hay un reflejo en la referencia de `mastra-scorer`, en la de `summarization` y en la interfaz de comparación.
- **Coste y tokens en el resumen de `startExperiment`** (punto 10): no figuran en el tipo devuelto.
- **Comparación en la CLI** (corregido en la revisión sobre `55a9d8f2`; antes constaba como no buscada): existe `mastra datasets experiments compare` (`packages/cli/src/commands/datasets/datasets.ts:249-259`). Lo que no existe es una salida con deltas o regresión por scorer: imprime el JSON del método público.

## Sin verificar

1. **Páginas de mastra.ai**: no descargué y leí el HTML de cada página. Comprobé que 13 respondieron 200 y que cuatro frases distintivas coinciden con el fuente del repositorio (`experiments`, `overview`, `compareExperiments`, `datasets`); el resto del contenido citado procede de los `.mdx` del clon, no de las páginas servidas.
2. **Páginas de referencia de scorers concretos** (`docs/reference/evals/*.mdx` salvo las citadas): leí de cada una solo lo que cito; no repasé las fórmulas de todos los scorers (`faithfulness`, `hallucination`, `context-*`, `noise-sensitivity`, `prompt-alignment`, `tone`...). La clasificación código/juez de la sección 1.5 se basa en el contenido de las carpetas `code/` y `llm/` y en que cada índice de `llm/` declara `judge:`; no ejecuté ningún scorer.
3. **Páginas `multi-turn.mdx` y `evals-with-memory.mdx`**: solo leí encabezados y el apartado de tarea en línea; el resumen de `multi-turn-judge` (`built-in-scorers.mdx:30`) no se contrastó con el código.
4. ~~**Acción "Create Scorer" en la cola de revisión**~~ (resuelto en la revisión sobre `55a9d8f2`): es una propiedad opcional `onCreateScorer` de `DatasetReview` (`packages/playground/src/domains/review/components/dataset-review.tsx:107`, `:427`, `:500`); la página de Studio que lo monta, `packages/playground/src/pages/experiments/review-queue/index.tsx:104-125`, no la pasa, así que en este commit la acción no aparece en esa página. No busqué otros anfitriones fuera de este repositorio.
5. **Datasets y almacenamiento por adaptador** (parcialmente resuelto): ahora leí LibSQL, Postgres y DuckDB (sección "Recorrido", punto 7). Siguen sin leerse MongoDB, MySQL, Spanner y los demás adaptadores, cuyo soporte de simulacros, `null` y transacciones varía (`experiments.mdx:507`; `datasets.mdx:129-141`).
6. ~~**Cálculo del "Judge cost" en Studio**~~ (resuelto en la revisión sobre `55a9d8f2`): `usageById` lo produce `useExperimentsItemUsage`, que pide `getMetricBreakdown` con `name: [tokens de entrada, tokens de salida]`, `aggregation: 'sum'`, `groupBy: ['traceId','name','rootEntityType']` y `filters: { experimentId }` (`client-sdks/react/src/hooks/experiments/use-experiment-item-usage.ts:96-100`); un grupo cuenta como juez si `rootEntityType === 'scorer'` (`usage-accumulator.ts:31`; se separa en `use-experiment-item-usage.ts:43`) y el coste es la suma de `estimatedCost` por grupo (`usage-accumulator.ts:49`). Detalle en "Recorrido", punto 6.
7. ~~**Si alguna ruta o la CLI expone la función inferior**~~ (resuelto en la revisión sobre `55a9d8f2`): su único llamador fuera de pruebas es `manager.ts:345`; ninguna ruta ni subcomando la devuelve tal cual (sección 4.3).
8. **Ninguna ejecución**: no ejecuté Mastra, Studio ni ningún experimento; todo proviene de la lectura de la documentación y del código.

---

## Reutilizar resultados anteriores y gastar menos

Alcance: qué hace Mastra para no volver a ejecutar ni volver a pagar resultados antiguos. Mismo commit `a7e6614c` (rama `main`) y mismas reglas de cita que arriba. Se leyó `docs/evals/experiments.mdx` completo y el código que lo sustenta. Los hechos van aparte de las interpretaciones, marcadas como "Interpretación".

### R1. Reutilización de la línea base

Hecho:
- La comparación **lee de almacenamiento**, no ejecuta nada. `compareExperiments` carga ambos experimentos, sus filas de resultado y sus scores con `getExperimentById`, `listExperimentResults` y `listScoresByRunId` (`packages/core/src/datasets/experiment/analytics/compare.ts:76-106`). El método público hace lo mismo para cada experimento (`packages/core/src/datasets/manager.ts:342-360`). La guía lo dice así: "Mastra saves the experiment history so you can return to earlier results" (`docs/guides/build-an-eval-loop.mdx:271`) y el flujo es ejecutar la línea base una vez, cambiar el agente, ejecutar la nueva versión y comparar (`:247-269`; el paso de mantener fijos dataset y scorer, `:64`).
- Un experimento guardado sirve de línea base sin llamadas nuevas al modelo: basta pasar su id en `baselineId` (`docs/reference/datasets/compareExperiments.mdx:55-60`). Ambos deben pertenecer al mismo almacenamiento; si las versiones de dataset difieren se emite un aviso, no un error (`compare.ts:88-94`).
- **Trazas de producción pasadas como línea base**: no hay una función que convierta trazas en un experimento. Lo que existe: (a) puntuar trazas guardadas sin reejecutar (R3); (b) guardar una traza como item de dataset, con su salida precargada como `groundTruth` (sección 3.3 de este informe); (c) volcar salidas externas en un experimento sin objetivo (R2). En el esquema de scores existen `datasetId` y `datasetItemId` con el comentario "Lets baseline scores join back to dataset items (ground truth) without re-running" (`packages/core/src/storage/constants.ts:193-196`); el flujo de puntuación de trazas acepta esos campos por objetivo (`packages/core/src/evals/scoreTraces/scoreTracesWorkflow.ts:118-150`, `:257-262`, `:309-310`). Ningún `.mdx` de `docs/` menciona `datasetItemId` en este contexto.

### R2. Experimentos dirigidos por quien llama que ingieren resultados externos

Hecho:
- Se crea un experimento **sin objetivo** (`createExperiment` sin `targetType`/`targetId`); "Creating the experiment without a target is what lets you submit results yourself" (`docs/evals/experiments.mdx:625`). Se vuelcan resultados con `submitExperimentResult` y se cierra con `finalizeExperiment`; ambos escriben "to the same tables as native runs, so Studio views, comparisons, and review summaries work unchanged" (`experiments.mdx:570-575`).
- Mastra no llama al modelo en esa vía: "Without a target Mastra never executes or scores items" (mensaje de error en `packages/core/src/datasets/dataset.ts:772-777`). Un experimento con objetivo rechaza `submitExperimentResult` (`dataset.ts:1049`; `experiments.mdx:648`).
- Qué debe llevar cada resultado (`dataset.ts:1026-1100`; `docs/reference/datasets/submitExperimentResult.mdx:40-117`): solo son obligatorios `experimentId` e `itemId`, y el item debe existir en el dataset en la versión fijada del experimento (`dataset.ts:1062-1072`, error `DATASET_ITEM_NOT_FOUND`). Opcionales: `attempt` (0 por defecto), `input` y `groundTruth` (por defecto los del item en esa versión), `output` (si falta se guarda `null`), `error`, `startedAt`/`completedAt` (por defecto la hora actual), `traceId` y `scores: [{ scorerId, scorerName?, score, reason?, metadata? }]`.
- Los scores se aportan ya calculados; Mastra no ejecuta scorers sobre lo ingerido: crear un experimento con `scorers` y sin objetivo falla (`dataset.ts:772-777`). Los scores ingeridos se guardan con `runId = experimentId`, `source: 'TEST'` y `hasJudge: false` (`dataset.ts:1099-1128`). Los fallos de guardado de score no hacen fallar el envío; vuelven en `scoreFailures` (`experiments.mdx:638`).
- Para casos con identificadores propios: `externalId` por item y mapa a los ids de Mastra con `addItems` (`experiments.mdx:605-617`).
- `finalizeExperiment` calcula `succeededCount`, `failedCount` y `skippedCount` a partir de las filas guardadas; los items nunca enviados cuentan como `skipped` (`experiments.mdx:650-661`, `:675`).
- `task` en línea: función que recibe `{ input, mastra, groundTruth, metadata, signal }` y devuelve la salida (`packages/core/src/datasets/experiment/types.ts:160-166`); los scorers del experimento se ejecutan sobre lo que devuelva (`experiments.mdx:87-91`, ejemplo con `scorers` en `docs/evals/evals-with-memory.mdx:98-150`).
- Interpretación: una `task` que devolviera una salida ya guardada (por ejemplo leída del `metadata` del item) evitaría la llamada al modelo del objetivo y conservaría los scorers de Mastra; la documentación no describe ese uso.

### R3. Puntuar trazas guardadas después, sin reejecutar

Hecho:
- Qué necesita: observabilidad configurada con las trazas almacenadas, el scorer registrado en `Mastra` y almacenamiento (`docs/evals/overview.mdx:183-207`). La traza debe tener un span raíz de agente con salida; si no, lanza `Root agent span has no output` (`packages/core/src/evals/scoreTraces/utils.ts:342-344`). Reconstruye la entrada (mensajes de entrada, mensajes de sistema del span LLM principal, mensajes recordados) y la salida (`utils.ts:336-361`).
- Qué hace: ejecuta el scorer sobre la traza como un lote; cada score guarda `traceId`, `spanId`, `batchId` y opcionalmente `datasetId`/`datasetItemId` (`scoreTracesWorkflow.ts:280-310`). No ejecuta el agente ni el prompt.
- Qué no puede: no pasa `groundTruth` al scorer (`scoreTracesWorkflow.ts:210-250`), así que los scorers que lo exigen no sirven (sección 5 de este informe); no genera una salida nueva con un prompt distinto, solo juzga la ya registrada; los scorers con juez siguen costando una llamada por paso (sección 10). Las filas heredadas se marcan `source: 'TEST'` (`scoreTracesWorkflow.ts:304`).
- Cada resultado de experimento guarda `traceId` (`constants.ts:696`), de modo que las trazas de experimentos pasados también son puntuables más tarde (interpretación sobre ese campo).

### R4. Versionado: qué registra un experimento y cómo saber si un resultado sigue siendo válido

Hecho:
- Lo que guarda `mastra_experiments`: `datasetVersion`, `agentVersion` (texto), `scorerVersions` (versiones fijadas de scorers almacenados), `provenance { source, sourceId, sourceVersion, metadata }`, `runnerAttestation`, `targetType`/`targetId`, agrupación y `metadata` (`constants.ts:647-679`; `packages/core/src/storage/types.ts:3082-3091`). Con `agentModel` se escribe el modelo en `metadata.agentModel` "so runs on different models can be told apart" (`experiment/agent-model.ts:36-46`).
- `agentVersion` lo aporta quien llama (`experiment/types.ts:276-277`); si se pasa, la ejecución resuelve esa versión almacenada del agente (`experiment/resolve-target.ts:12-22`) y se puede filtrar experimentos por ella (`dataset.ts:537-547`, `:564`). No encontré código que lo rellene solo ni que guarde el texto de las instrucciones o un hash. Quién lo rellena, comprobado en `55a9d8f2`: el diálogo de Studio para lanzar un experimento lo envía cuando el objetivo es un agente (`packages/playground/src/domains/datasets/components/experiment-trigger/new-experiment-dialog.tsx:79-82`, `:122`) y el botón "Rerun" lo precarga del experimento anterior (`.../experiments/components/rerun-experiment-button.tsx:60`); la ruta HTTP lo acepta en el cuerpo (`packages/server/src/server/handlers/datasets.ts:976`, `:1056-1064`), por lo que la CLI genérica `mastra api` también (`packages/cli/src/commands/api/route-metadata.generated.ts:6157`). `createExperiment` (modo dirigido por quien llama) no tiene parámetro `agentVersion` (`dataset.ts:736-751`) y la ruta con `start: false` tampoco se lo pasa (`handlers/datasets.ts:1022-1033`); el trabajador `mastra experiment` de la CLI ejecuta con datos en línea y no fija ni `agentVersion` ni `datasetVersion` (`packages/cli/src/commands/experiment/runtime.ts:534-570`).
- `scorerVersions`: con un Editor configurado, crear el experimento fija la versión vigente de cada scorer almacenado, y cada item se puntúa con esa versión aunque alguien edite el scorer durante la ejecución; "Scorers registered in code aren't versioned" (`experiments.mdx:287`).
- Versión de dataset: añadir, actualizar o borrar items sube la versión; el experimento fija la versión al crearse y las ejecuciones se resuelven contra ella (`docs/evals/datasets.mdx:254`; `experiments.mdx:673`, `:725-735`). Para qué sirve, en sus palabras: "This lets you pin experiments to a specific snapshot of the data" (`datasets.mdx:254`) y "Each mutation creates a new version, so you can reproduce past experiments exactly" (`datasets.mdx:12`).
- Detección de obsolescencia: la única comprobación que encontré es la diferencia de versión de dataset entre dos experimentos (aviso en `compare.ts:88-94`; la interfaz de comparación recibe `versionMismatch`, `experiments-comparison-summary.tsx:45`). No hay comprobación de que el prompt o el agente cambió desde la ejecución, ni invalidación de resultados.

### R5. Cachés, deduplicación y reanudación

Hecho:
- No encontré caché de respuestas del modelo, deduplicación de peticiones idénticas ni "saltar items ya ejecutados" en el código de experimentos (`packages/core/src/datasets/experiment/*.ts`, `dataset.ts`: las coincidencias de `resume` son del bucle de suspensión de workflows, `executor.ts:120-136`, `:819-826`) ni en `docs/evals`, `reference/datasets` y la guía. Una búsqueda de `cache`, `dedup`, `replay`, `memoiz` no devolvió nada relevante.
- Lo que sí existe es **idempotencia de escritura**, no de ejecución: las filas de resultado hacen upsert por `(experimentId, itemId, attempt)` en los caminos dirigidos por quien llama y los ids de score son deterministas en esos mismos caminos (`item.ts:81-97`, `:209`, `:213`; `scorer.ts:307-314`); el ejecutor nativo inserta sin upsert y sin id estable de score (`experiment/index.ts:679`, `:639-653`). En los experimentos duraderos un item cortado por una caída "runs again" y deja una sola fila; "Workflow targets can run twice after a crash. ... The item still counts once" (`experiments.mdx:554`, `:566`). No vi en `experiment/workflow.ts`, `durable.ts` ni `index.ts` una comprobación de filas existentes antes de ejecutar un item. Confirmado leyendo `index.ts` y `executor.ts` enteros y `workflow.ts` en `55a9d8f2`: lo único que se omite es el experimento ya terminado (`workflow.ts:114` devuelve `[]` si el estado es `completed` o `failed`; `dataset.ts:955`, `:1057` lanzan `EXPERIMENT_ALREADY_FINALIZED`); `runExperimentItem` no consulta resultados previos antes de ejecutar (`dataset.ts:933-1018`).
- Un experimento nativo que se detiene (AbortSignal) marca los items restantes como `skipped` (`experiments.mdx:722-723`); no hay una operación para reanudarlo sobre esos items salvo, en el modo dirigido por quien llama, volver a llamar a `runExperimentItem` mientras el experimento no esté finalizado (R7).

### R6. Subconjuntos y control de coste

Hecho:
- `startExperiment` no admite filtro, muestreo ni límite de items: su configuración es `ExperimentConfig` sin `datasetId` ni `data`, "The dataset is always the data source" (`experiment/types.ts:296-303`). Recorre todos los items de la versión elegida (`version`).
- Subconjuntos posibles: (a) modo dirigido por quien llama, llamando `runExperimentItem` solo para los items elegidos (`experiments.mdx:572`, `:592-602`); los no ejecutados quedan `skipped` al finalizar (`:675`); (b) `runEvals` con un array `data` propio (`docs/evals/running-in-ci.mdx:18-47`); (c) `scorers: []` o `scorerIds: []` por item para no gastar jueces (`experiments.mdx:265`, `:270-274`).
- Controles que la documentación nombra: `maxConcurrency` (por defecto 5), `itemTimeout`, `maxRetries` (por defecto 0, con retroceso exponencial; los errores de simulacro y los de aborto no se reintentan), `AbortSignal` (`experiments.mdx:679-723`; `experiment/types.ts:241`, `item.ts:58-60`); en `runEvals`, `concurrency` con valor por defecto 1 (`docs/reference/evals/run-evals.mdx:122-127`); el aviso de Vitest sobre el tráfico multiplicado por la concurrencia (`docs/evals/vitest-integration.mdx:181-183`); `persistence: { experiments: 'none', scores: 'none' }` solo omite escrituras en almacenamiento, no llamadas (`experiments.mdx:303-325`); simulacros de herramientas y `unmockedToolPolicy: 'deny'` para evitar llamadas con efectos (`experiments.mdx:409-451`).
- Puntuación en vivo: `sampling.rate` y filtros de elegibilidad limitan cuánto se puntúa (`docs/evals/overview.mdx:110-149`); solo aplica a la puntuación en vivo.
- La documentación de experimentos no contiene una sección sobre coste de los experimentos ni recomendaciones de cuántos items o repeticiones usar (ver también la sección 10 de este informe).

### R7. Repeticiones: cómo se crean y guardan, y si se pueden añadir después

Hecho:
- Dos mecanismos distintos:
  1. **`attempt`**: filas dentro de un mismo experimento, identidad `(experimentId, itemId, attempt)`, base cero. Solo se asigna en el modo dirigido por quien llama: `runExperimentItem({ experimentId, itemId, attempt })` o `submitExperimentResult({ ..., attempt })` (`dataset.ts:933-945`, `:1026-1032`; `docs/reference/datasets/runExperimentItem.mdx:59`; `submitExperimentResult.mdx:54`). Si no se indica, 0. Los reintentos deben reutilizar el mismo `attempt`; para ensayos deliberados se usan 0, 1, 2... (`experiments.mdx:672`). El runner nativo (`startExperiment`) no asigna `attempt` (no aparece en `experiment/index.ts` ni `executor.ts`): cada item se ejecuta una vez.
  2. **`grouping.trialIndex`**: un experimento por ensayo, etiquetado con `experimentSetId`, `comparisonId`, `variantId` y `trialIndex`; el comentario de tipo muestra cuatro experimentos (dos variantes por dos ensayos), no cuatro intentos de un experimento (`packages/core/src/storage/types.ts:3094-3135`). Se asigna al crear y no se cambia con la actualización (`types.ts:3094-3120`); se acepta en `createExperiment` y `startExperiment` (`dataset.ts:466-479`, `:748`) y se filtra con `listExperiments` (`dataset.ts:544-574`).
- **Añadir un intento más tarde**: sí, sin tocar los demás, mientras el experimento no esté finalizado. Cada `attempt` nuevo es una fila nueva por upsert; los otros no se reejecutan (`dataset.ts:1080-1100`). Después de `finalizeExperiment` (estado `completed` o `failed`), tanto `runExperimentItem` como `submitExperimentResult` fallan con `EXPERIMENT_ALREADY_FINALIZED` (`dataset.ts:955`, `:1057`; `experiments.mdx:674`). Finalizar es idempotente y terminal.
- Lectura: la comparación promedia los scores de los intentos de un item (`compare.ts:229-245`), pero el listado que muestra la salida por item conserva una sola fila por item (la última de la lista), porque indexa por `itemId` (`manager.ts:355-360`). En el código de Studio de experimentos no aparece `attempt` (búsqueda en `packages/playground-ui/src/domains/experiments` y `packages/playground/src/pages/experiments`).

### R8. Lo que dice la documentación sobre reutilizar salidas al cambiar el prompt

Hecho:
- La documentación presenta el cambio de prompt o de modelo como "reruns the evals to see whether the change helped" y compara con la ejecución anterior guardada (`docs/guides/build-an-eval-loop.mdx:39`, `:63`, `:255`, `:289`, `:336`). Del lado de la línea base, el motivo explícito es conservarla fija: "Keep the dataset and scorer fixed so you can assess the effect of that change" (`:64`), y que "This run becomes the comparison point for your next change" (`:251`).
- Motivo para reejecutar la línea base: tras ampliar el dataset, la guía manda ejecutar el dataset ampliado antes de cambiar el agente ("Run the expanded dataset before changing the agent", `:322`), lo que coincide con que cada cambio de items crea una versión nueva (R4). Interpretación: la línea base antigua deja de cubrir los items nuevos.
- Las páginas leídas no explican un método para reutilizar salidas antiguas ni para decidir que siguen siendo válidas tras un cambio de prompt; no proponen reducir llamadas, solo conservar y comparar ejecuciones (`experiments.mdx:15`, `:575`).

### No encontrado (esta sección)

- Caché de respuestas del modelo, deduplicación de peticiones idénticas o "saltar items ya ejecutados" en experimentos nativos o duraderos.
- Filtro, muestreo o límite de items en `startExperiment`.
- Conversión de trazas de producción en experimento (línea base) con una sola función.
- Detección de resultados obsoletos por cambio de prompt, de instrucciones o del agente (solo diferencia de versión de dataset); el `agentVersion` no se rellena solo.
- Asignación de `attempt` por el runner nativo; reintentos o repeticiones automáticas "N veces".
- Orientación en la documentación sobre coste de experimentos o sobre cuántas repeticiones usar.

### Sin verificar (esta sección)

1. No ejecuté ningún experimento: el comportamiento de `runExperimentItem` tras finalizar, el de `attempt` y el de la comparación con varios intentos se leyó en código, no se probó.
2. ~~La ausencia de caché y de "saltar ya ejecutados"~~ (resuelto en gran parte en la revisión sobre `55a9d8f2`): leí enteros `experiment/index.ts` (920 líneas), `executor.ts` (942), `item.ts`, `retries.ts` y `workflow.ts`, y recorrí los llamadores de las funciones que escriben o leen resultados; las únicas cachés de `packages/core/src/llm` que encontré son de tokens de autenticación de la pasarela de Azure (`llm/model/gateways/azure.ts:372-410`, `:482-492`), no de respuestas. `packages/_llm-recorder` es un paquete interno privado de "LLM response recording and replay for tests" (`package.json`, descripción) y no interviene en el ejecutor de experimentos. No leí `durable.ts` línea a línea (99 líneas, solo su uso) ni el resto de `packages/core/src/agent` en busca de cachés.
3. ~~Cómo se rellena `agentVersion` desde Studio o la CLI~~ (resuelto en la revisión sobre `55a9d8f2`; ver R4).
4. ~~El upsert de resultados solo se leyó en el adaptador en memoria~~ (resuelto en la revisión sobre `55a9d8f2` para LibSQL y Postgres: índice único `(experimentId, itemId, attempt)` en ambos, `ON CONFLICT` en LibSQL y bloqueo `FOR UPDATE` por clave natural en Postgres; ver "Recorrido", punto 7). DuckDB no tiene dominio de experimentos. Faltan los demás adaptadores.
5. ~~Si Studio muestra los varios `attempt` de un item~~ (resuelto en la revisión sobre `55a9d8f2`): no los muestra; la tabla de comparación indexa los resultados por `itemId` y gana el último (`packages/playground-ui/src/domains/experiments/components/comparison/build-comparison-rows.ts:95-100`), mientras que los scores de la celda llegan promediados desde la ruta de comparación.
6. ~~Qué ruta rellena `datasetItemId`~~ (resuelto en la revisión sobre `55a9d8f2`): lo recibe `scoreTraceBatch` por objetivo (`scoreTracesWorkflow.ts:118-122`, `:356-363`), pero esa función solo se exporta (`evals/scoreTraces/index.ts:2`); ni `scoreTraces` ni la ruta `POST /observability/traces/score` (`packages/server/src/server/handlers/observability.ts:444-478`) lo pasan, y no encontré otro llamador en este repositorio.

---

## Recorrido por el grafo de código

Commit `55a9d8f2`. Método: el índice de CodeGraph de `D:\dev\reference\mastra` (24.070 archivos) para llamadores y llamados de cada símbolo (`codegraph callers`, `callees`), más lectura completa de `packages/core/src/datasets/experiment/index.ts` (920 líneas) y `executor.ts` (942). Cuando el grafo agrupó símbolos con el mismo nombre (por ejemplo las dos `compareExperiments`), lo resolví leyendo los imports. Las rutas son relativas a la raíz del clon; `exp/` abrevia `packages/core/src/datasets/experiment/`. Los hechos van separados de las interpretaciones.

### G1. Experimento nativo: de `startExperiment` a un item

Cadena de entrada:

- Síncrono: `Dataset.startExperiment` (`packages/core/src/datasets/dataset.ts:411`) → `runExperiment` (`exp/index.ts:136`).
- Asíncrono: Studio, diálogo de nuevo experimento (`packages/playground/src/domains/datasets/components/experiment-trigger/new-experiment-dialog.tsx:122`, mutación `triggerExperiment`) → ruta `POST /datasets/:datasetId/experiments` `TRIGGER_EXPERIMENT_ROUTE` (`packages/server/src/server/handlers/datasets.ts:951`, llamada en `:1056`) → `Dataset.startExperimentAsync` (`dataset.ts:428`): valida scorers (`:434`), cuenta items y rechaza si no hay (`:454`), fija versiones de scorer y crea la fila del experimento (`:464-486`) y, o bien lanza el workflow duradero (`:488-499`, ver G9), o bien `void runExperiment(...)` sin esperar (`:509`), marcando `failed` si la promesa rechaza (`:509-526`). Devuelve `{ experimentId, status: 'pending', totalItems }`.
- Trabajador de la CLI: `runExperimentWorker` (`packages/cli/src/commands/experiment/runtime.ts:317`) → `runExperiment` con `data` en línea (`:534-572`), ver G8.

Dentro de `runExperiment` (`exp/index.ts`), en orden:

1. Resolver items (`:240-316`): `data` en línea (`datasetVersion = null`, `:266`) o `getItemsByVersion` del dataset (versión pedida o la actual, `:283`); sin items lanza `EXPERIMENT_NO_ITEMS` (`:291`).
2. Resolver el objetivo (`:318-368`): `task` en línea o `resolveTarget` (`:349`; `exp/resolve-target.ts:20-74`, que usa `agentVersion` solo para agentes) y construye `execFn` → `executeTarget`.
3. Resolver scorers y fijar versiones (`:393-442`): `pinStoredScorerVersions` solo con Editor configurado (`exp/scorer.ts:166-181`); precedencia experimento → item → dataset (`:549-560`).
4. Crear la fila `mastra_experiments` y pasarla a `running` (`:444-478`) y emitir `experiment.run.started` (`:483`).
5. Ejecutar los items con `p-map` y `concurrency: maxConcurrency` (por defecto 5) (`:526`, `:785`). Por item, en el mismo hueco de concurrencia: comprobación de cancelación (`:533`), señal de timeout (`:563-566`), `beforeEach` (`:575`), `executeWithRetries(execFn)` (`:598`), `flushForTrajectoryScorers` (`:638`), `runScorersForItem` (`:639`), `runStepScorersForItem` (`:655`), `addExperimentResult` (`:679`), contadores, `afterEach`, actualización de progreso cada 2 s (`:513`, `:757-766`) y evento `experiment.item.completed`.
6. Cerrar (`:856-920`): `status = failed` solo si fallaron todos los items, si no `completed` (con `completedWithErrors` si hubo algún fallo) (`:858-860`), `experiment.run.finished`, `updateExperiment` con contadores y `afterAll`.

Un item, de objetivo a score (`exp/executor.ts`):

- `executeTarget` (`:127`) comprueba la señal, mezcla `requestContext` (el del item gana) y despacha por `targetType`: `executeAgent` (`:170`), `executeAgentController`, `executeWorkflow` (`:200`), `executeScorer` (`:203`); compite con la señal mediante `raceWithSignal` (`:215`). Cualquier excepción vuelve como `{ output: null, error }`, nunca se propaga.
- Agente (`:275-455`): `agent.generate(input, { scorers: {}, returnScorerData: true, tracingOptions: { traceId, metadata: { experimentId } }, ... })` (`:356-373`); `scorers: {}` evita la puntuación en vivo del propio agente. Guarda un `AgentExperimentOutput` recortado (`:422`) y devuelve `traceId`, `spanId` y los datos para scorers (`scoringData`). Con memoria inyecta un hilo nuevo por item y desactiva el título (`:308-340`).
- Workflow (`:791-861`): `createRun({ disableScorers: true })` (`:811`), `run.start`, y bucle de reanudación automática de hasta 10 ciclos (`:121`) si el item trae `resumeSteps`/`resumeData`.
- Quién llama al objetivo: `execFn` dentro de `executeWithRetries` dentro del callback de `p-map`.

Reintentos y abortos:

- `executeWithRetries` (`exp/retries.ts:41-79`): reintenta mientras haya error y queden `maxRetries` (por defecto 0), con espera `min(1000·2^n, 30000)` ms más hasta 20 % de jitter (`:52-53`); no reintenta si el mensaje contiene "abort" (`:49`) ni los códigos de simulacro de herramienta y de controlador no soportado (`:11-17`, `:50`). Si salta el timeout del item durante la espera, el item falla con ese error.
- El timeout es una sola `AbortSignal.timeout(itemTimeout)` por item que cubre todos los reintentos (`index.ts:563`); se combina con la señal del experimento, que a su vez se combina con la del despachador de eventos (`:170-174`, `:564-566`).
- Si la señal global ya estaba abortada al empezar un item, se lanza `AbortError` (`:533-534`), que sale por el `catch` externo (`:789`): resumen `failed`, restantes como `skipped` y `outcome: 'cancelled'` (`:823`). Si se aborta con items en vuelo, estos fallan individualmente y el experimento puede cerrarse `completed` con `outcome: 'cancelled'` (`:883-887`).

Items fallidos: un error del objetivo se guarda en la fila (`error`) y cuenta en `failedCount`; no detiene el experimento. Un scorer que falla deja `score: null` y `error` en el resultado (`exp/scorer.ts:573-601`) y no se escribe score. Un fallo al escribir la fila de resultado no aborta: sube `persistenceFailures` y se anota `persistenceError` en el item (`index.ts:679-710`, `:697`). Una excepción no capturada del callback (por ejemplo un fallo del observador de eventos) corta `p-map` y cae al `catch` externo, que marca el experimento `failed` y relanza el error si lo causó el observador (`:789-815`).

Dónde corren los scorers y qué se escribe, en orden (por item): (1) `runScorersForItem` lanza todos los scorers del item a la vez con `Promise.allSettled`, sin límite propio (`exp/scorer.ts:364`), y cada uno escribe su score al terminar (`:383-404`); (2) `runStepScorersForItem` (`:617`) puntúa los pasos de workflow; (3) `addExperimentResult` (`index.ts:679`). Es decir, los scores se escriben antes que la fila de resultado, y con `persistence.scores: 'none'` no se escriben (`index.ts:165`).

No encontrado: un modo de reanudar `runExperiment` sobre items ya escritos (el experimento nativo vuelve a ejecutarlo todo; ver G9); un límite de concurrencia entre los scorers de un mismo item.

Sin verificar: no ejecuté nada; el comportamiento de `p-map` ante rechazos (detiene al primer error, por defecto) se deduce de su uso y de la rama `AggregateError` del `catch` (`index.ts:814`), no de su código fuente.

### G2. Camino dirigido por quien llama

Cadena HTTP: crear = `POST /datasets/:id/experiments` con `start: false` (`handlers/datasets.ts:1021-1043`) → `Dataset.createExperiment` (`dataset.ts:736`); `RUN_EXPERIMENT_ITEM_ROUTE` (`:1096`, llama `ds.runExperimentItem` en `:1126`) → `Dataset.runExperimentItem` (`dataset.ts:933`) → `executeExperimentItem` (`exp/item.ts:95`); `SUBMIT_EXPERIMENT_RESULT_ROUTE` (`:1143`, `ds.submitExperimentResult` en `:1179`) → `Dataset.submitExperimentResult` (`dataset.ts:1026`) → `upsertExperimentResult` (`:1080`); `FINALIZE_EXPERIMENT_ROUTE` (`:1202`, `:1217`) → `Dataset.finalizeExperiment` (`dataset.ts:1150`). Cliente: `client.runExperimentItem`, `submitExperimentResult` y `finalizeExperiment` (`client-sdks/client-js/src/client.ts:2754`, `:2769`, `:2785`).

Validación y campos:

- `createExperiment`: `targetType` y `targetId` van juntos o ninguno (`EXPERIMENT_INVALID_TARGET`, `dataset.ts:766`); `scorers` exige objetivo (`:774`); con objetivo, comprueba que existe en el registro (`:786`); la creación es idempotente por `id`: reutiliza el experimento si coincide dataset y objetivo, si no `EXPERIMENT_ID_CONFLICT`, y repara uno que quedó `pending` (`:803-840`, conflicto `:815`); falla con `EXPERIMENT_NO_ITEMS` sin items (`:848`); fija `datasetVersion` y `scorerVersions` (`:856`, `:859-870`) y maneja la creación concurrente con el mismo id (`:879-892`). No admite `agentVersion` (`:736-751`).
- `runExperimentItem`: rechaza experimento sin objetivo (`EXPERIMENT_HAS_NO_TARGET`, `:947`) y finalizado (`EXPERIMENT_ALREADY_FINALIZED`, `:955`); el item debe existir en la versión fijada (`DATASET_ITEM_NOT_FOUND`, `:970`); `attempt` por defecto 0 (`:993`). Aplica la misma precedencia de scorers que el nativo (`exp/item.ts:127-139`) y falla el item, sin ejecutar el objetivo, si un scorer no se resuelve (`:160-161`); resuelve el almacén de experimentos antes de ejecutar para no gastar si falta (`:142-151`).
- `submitExperimentResult`: rechaza experimento con objetivo (`EXPERIMENT_HAS_TARGET`, `:1049`) y finalizado (`:1057`); solo `experimentId` e `itemId` son obligatorios; `input` y `groundTruth` toman por defecto los del item en la versión fijada (`:1085-1087`); `output` por defecto `null`; `startedAt` y `completedAt` por defecto la hora actual; `retryCount: 0` (`:1080-1097`).

Cómo se asigna `attempt`: lo pasa quien llama (`args.attempt ?? 0`, `dataset.ts:993`, `:1083`; `exp/item.ts:97`); ningún código lo incrementa solo. La clave de escritura es `(experimentId, itemId, attempt)`.

Qué calcula `finalizeExperiment` (`dataset.ts:1150-1198`): si ya está `completed` o `failed`, devuelve el registro sin recalcular (`:1151-1153`); si no, pagina `listExperimentResults` de 100 en 100 y reduce los intentos de cada item (`:1166-1180`): `succeeded` si algún intento no tiene error, `failed` si todos fallaron; `skipped = max(0, totalItems − items distintos con fila)` (`:1189`); escribe `status: 'completed'` (`:1193`; nunca `failed`, aunque todos los items fallen) y `completedAt`. Observación: difiere del cierre nativo, que marca `failed` cuando fallan todos los items (`exp/index.ts:858`).

Orden de escritura en `runExperimentItem` (`exp/item.ts`): ejecutar el objetivo (`:160-180`) → scorers con `experimentScoreKey` (`:182-210`) → `upsertExperimentResult` (`:213-231`). En `submitExperimentResult`: primero la fila (`dataset.ts:1080`) y después los scores uno a uno con `validateAndSaveScore` (`:1105-1141`); los fallos de score van a `scoreFailures` sin tumbar el envío.

No encontrado: un contador automático de `attempt`; `agentVersion` en `createExperiment`.

Sin verificar: no ejecuté los caminos HTTP; la ausencia de transacción entre fila y scores se deduce del orden de las llamadas.

### G3. Comparación

Llamadores del método público `DatasetsManager.compareExperiments` (`packages/core/src/datasets/manager.ts:296`), por grafo y búsqueda de texto: la ruta `POST /datasets/:datasetId/compare` (`handlers/datasets.ts:1408-1428`), la CLI (`packages/cli/src/commands/datasets/datasets.ts:249-259`), `useCompareExperiments` (`client-sdks/react/src/hooks/datasets/use-compare-experiments.ts:30`), Studio (`packages/playground/src/domains/experiments/components/comparison/studio-experiments-comparison.tsx:35`, `studio-compare-metrics-menu.tsx:20`), `PlatformDatasets` (`packages/platform/src/datasets/platform-datasets.ts:220`) y la plantilla `templates/template-organization-intelligence/src/mastra/evaluation/reports.ts:22`, `:44`. La función de análisis `analytics/compare.ts:55` solo la llama `manager.ts:345`.

Cadena: ruta → `manager.compareExperiments` → por contendiente `compareExperimentsInternal(mastra, { experimentIdA: baseline, experimentIdB })` (`manager.ts:343-346`) → `getExperimentById`, `listExperimentResults` y `listScoresByRunId` de cada lado (`compare.ts:76-106`) → `groupScoresByScorerAndItem` (`:229-245`) → `computeScorerStats` (`aggregate.ts:37`) → `ScorerComparison` por scorer.

Qué devuelve la ruta frente a lo que calcula Studio: la ruta devuelve `{ baselineId, items[{ itemId, input, groundTruth, results }] }` (`manager.ts:401`); el cliente de Studio calcula deltas por item, duración, coste y tokens en `buildComparisonRows` (`build-comparison-rows.ts:140-186`) y medias por columna en `experiments-comparison-summary.tsx:58-96`. Studio añade tres consultas propias: filas de resultado (`useAllDatasetExperimentResultsQueries`), scores con razón (`useScoresByExperimentIdsQueries`) y uso (`useExperimentsItemUsage`), porque la razón y el uso no vienen en la ruta (`studio-experiments-comparison.tsx:35-62`).

Cómo se pliegan varios intentos: (a) scores: `groupScoresByScorerAndItem` promedia los scores de todos los intentos de un item por scorer, ignorando nulos (`compare.ts:229-245`); (b) `output`, `input` y `groundTruth` de la ruta salen de `resultsByExperiment`, un `Map` por `itemId`, donde la última fila listada sustituye a las anteriores (`manager.ts:355-360`); (c) Studio indexa los resultados por `itemId` y gana el último (`build-comparison-rows.ts:95-100`). Interpretación: con varios intentos, la salida visible es la de uno solo mientras el score es la media de todos; no hay otro criterio de cuál es "el último" que el orden de `listExperimentResults`.

Dato extra: los scores se leen por `runId = experimentId` en el almacén heredado de scores (`compare.ts:103-106`); un experimento con `persistence.scores: 'none'` no tiene scores comparables por esta vía.

No encontrado: umbral de regresión configurable desde la ruta (el manager no pasa `thresholds`, `manager.ts:345`); varianza o intervalo.

Sin verificar: el orden con que cada adaptador devuelve `listExperimentResults` (decide qué intento "gana"); no lo leí en LibSQL ni en Postgres.

### G4. `scoreTraces`

Cadena: ruta `POST /observability/traces/score` `SCORE_TRACES_ROUTE` (`packages/server/src/server/handlers/observability.ts:444-478`; resuelve el scorer con `mastra.getScorerById`, responde al instante y lanza `scoreTraces` sin esperar) → `scoreTraces` (`packages/core/src/evals/scoreTraces/scoreTraces.ts:4-34`; arranca el workflow interno `__batch-scoring-traces` y registra los errores en lugar de lanzarlos) → paso `__process-trace-scoring` (`scoreTracesWorkflow.ts:12-93`, `p-map` con concurrencia 3, `:67-91`) → `scoreTrace` (`:269`) → `scoreTraceTarget` (`:274`) → `resolveTraceAndSpan` (`:170-200`) → `runScorerForTrace` (`:210`) → `scorer.run` (`:227`) → `validateAndSaveScore` heredado (`:314`, definición `:421-434`) → `attachScoreToSpan` (`:315`, definición `:456`).

Qué lee de la traza: `observabilityStore.getTrace({ traceId })` (`:194`); el span objetivo es el `spanId` dado o el span raíz (`parentSpanId === null`) (`:157-167`). La entrada del scorer se construye en `buildScorerRun` (`:436-451`): para scorers de tipo `agent`, `transformTraceToScorerInputAndOutput(trace)` (mensajes de entrada, mensajes de sistema del span LLM principal, mensajes recordados, llamadas a herramientas y texto de salida; exige un span `agent_run` raíz con salida, `utils.ts:326-344`); para los demás, `input` y `output` del propio span.

Qué pasa al scorer y qué se escribe: `scoreSource: 'trace'`, `targetScope: 'span'`, tipo de entidad del span, `targetTraceId`, `targetSpanId` y contexto de correlación con tenencia (`:227-244`); **no** se pasa `groundTruth` ni `expectedTrajectory`. Si el scorer declara `notScorable`, no se escribe nada (`:287-289`). La fila se guarda con `source: 'TEST'`, `entityId = span.entityId || entityName`, y opcionalmente `batchId`, `datasetId`, `datasetItemId` (`:291-311`); el evento de observabilidad lo emite el propio `scorer.run` (`evals/base.ts:1221-1259`). `scoreTraceBatch` (`:327`) devuelve además `scoredCount`, `notScorableCount`, `failedCount` y resultados por objetivo, pero solo se exporta (`scoreTraces/index.ts:2`) y no encontré en este repositorio ninguna ruta o llamador que la use.

No encontrado: algo que pase `groundTruth` al puntuar trazas; un llamador de `scoreTraceBatch` fuera de pruebas.

Sin verificar: no leí `attachScoreToSpan` completo ni código de plataforma ajeno a este repositorio que pudiera consumir `scoreTraceBatch`.

### G5. De traza a item de dataset (lado servidor)

Cadena: Studio `TracesDatasetDialog` (`packages/playground/src/pages/traces/traces-dataset-dialog.tsx:10-35`) carga la traza con `useTraceAsItemData` y precarga con `traceAsDatasetItemValues` (`packages/playground-ui/src/domains/observability/components/trace-as-dataset-item.ts:67-81`; campos en la sección 3.3) → `StudioAddDatasetItemDialog` (`packages/playground/src/domains/datasets/components/add-dataset-item/studio-add-dataset-item-dialog.tsx:54`, mutación en `:108`) → hook `addItem` (`client-sdks/react/src/hooks/datasets/use-dataset-mutations.ts:83`) → ruta `POST /datasets/:datasetId/items` `ADD_ITEM_ROUTE` (`handlers/datasets.ts:516`, `ds.addItem` en `:554`) → `Dataset.addItem` (`dataset.ts:260`) → `store.addItem` (`packages/core/src/storage/domains/datasets/base.ts:180-184`, que delega en `batchInsertItems` con un solo item) → plan de identidad `planDatasetItemBatch` (`storage/domains/datasets/identity.ts:57`) → INSERT con versionado SCD-2 en el adaptador (LibSQL `stores/libsql/src/storage/domains/datasets/index.ts:1287-1305`).

Hecho clave: el servidor no tiene una función "desde traza": no recibe un `traceId` para leer la traza, solo el contenido ya formado por el cliente. Lo que persiste son los campos de `ADD_ITEM_ROUTE`: `externalId`, `input`, `groundTruth`, `requestContext`, `metadata`, `source`, `expectedTrajectory`, `toolMocks`, `unmockedToolPolicy`, `scorerIds` (`handlers/datasets.ts:528-552`). El `source` se valida contra `csv | json | trace | llm | experiment-result | candidate-screener` con `referenceId` opcional (`packages/server/src/server/schemas/datasets.ts:176-181`). Errores: esquema del dataset incumplido → 400, conflicto de identidad → 409, `externalId` vacío → 400 (`handlers/datasets.ts:567-585`).

Nuevo respecto a las secciones 3 y R: `externalId` es una clave de deduplicación de items. Si el mismo `externalId` llega con el mismo contenido, no se crea item ni versión nueva; si llega con contenido distinto, o el item estaba borrado, `DATASET_ITEM_IDENTITY_CONFLICT` (`identity.ts:30-40`, `:57-122`). Los campos comparados son `input`, `groundTruth`, `expectedTrajectory`, `toolMocks`, `unmockedToolPolicy`, `scorerIds`, `requestContext`, `metadata` y `source` (`identity.ts:11-21`). El helper de Studio no rellena `externalId` al guardar una traza (`trace-as-dataset-item.ts:61-81`), así que esas altas no se deduplican.

No encontrado: una ruta de servidor que cree items a partir de ids de traza; un `externalId` derivado del `traceId`.

Sin verificar: no leí `useTraceAsItemData` (cómo reconstruye `rootSpan` y trayectoria); asumo que Postgres comporta igual el plan de identidad por usar la misma base (`stores/pg/src/storage/domains/datasets/index.ts:1082`), sin leerlo entero.

### G6. Canalización del scorer en ejecución

Cadena (`packages/core/src/evals/base.ts`): `MastraScorer.run` (`:1040`) → comprueba que existe `generateScore` (`:1045-1051`) → abre el span del scorer con metadatos que incluyen `experimentId` si el contexto de correlación lo trae (`:1094-1100`) → construye el workflow `scorer-<id>` con un paso por etapa (`:1431-1468`, `createStep` por paso en `:1301`) → cada paso: si es función, la ejecuta; si es prompt object, llama al juez (`:1267-1300`) → acumula resultados, prompts y `judge.<paso>.executions` (`:1386-1395`) → un paso que devuelve `notScorable()` termina la ejecución (`:1217`, `:1223`) → emite el evento de observabilidad (`:1221-1259`) → devuelve score, razón, resultados y `judge`.

Dónde se llama al juez: al ejecutar un prompt object se crea un `Agent` efímero con id `judge`, el modelo y las instrucciones del scorer (`:1715-1730`) y se invoca con `judge.generateLegacy` (`:1815`, `:1840`, `:1867`) o `judge.stream` (`:1827`) según el modelo y los procesadores. El agente juez se registra en `Mastra` si hay instancia, de modo que sus llamadas al modelo generan spans y métricas como las de cualquier agente.

Dónde se registran tokens y coste:

- Tokens: `normalizeScorerJudgeUsage` (`:575-598`) normaliza `inputTokens`/`promptTokens`, `outputTokens`/`completionTokens`, total, razonamiento y caché; `addScorerJudgeUsage` (`:601`) acumula en la telemetría de la ejecución (`:1619`, `:1656`, `:1684`, `:1744`, `:1771`) y queda en `judge.<paso>.executions[].usage`.
- Coste en el registro `judge`: el campo `cost { amount, unit, source }` está definido (`:347-351`, `:522-527`) pero no encontré ningún código en `packages/core` ni en `packages/evals/src` que lo rellene.
- Coste en métricas (de donde lo toma Studio): el span del juez hereda `experimentId` en sus metadatos (`base.ts:1094-1100`); el exportador de observabilidad lo copia al evento (`observability/mastra/src/spans/base.ts:814`) y el estimador de precios `estimateCosts` (`observability/mastra/src/metrics/estimator.ts:84`, `:293-301`, `:341`) calcula `estimatedCost` y `costUnit` al extraer las métricas de tokens (`observability/mastra/src/metrics/auto-extract.ts:17`, `:92-100`). Studio consulta `getMetricBreakdown` filtrando por `experimentId` y agrupando por traza, métrica y tipo de entidad raíz (`client-sdks/react/src/hooks/experiments/use-experiment-item-usage.ts:96-100`); un grupo es de juez si `rootEntityType === 'scorer'` (`usage-accumulator.ts:31`).
- `exp/scorer.ts` no registra tokens ni coste de los scorers: guarda `score`, `reason` y metadatos de prompts (`:383-404`, `:446-493`).

Un `generateScore` que sea función es solo código; los scorers de `llm/` mezclan prompt objects y código (sección 1.5).

No encontrado: un productor de `judge.cost`; coste por experimento en el resumen de `startExperiment`.

Sin verificar: no leí `estimateModelCost` ni qué tabla de precios usa por defecto el estimador; no ejecuté un scorer con juez.

### G7. Almacenamiento: DuckDB y una base SQL

DuckDB (`stores/duckdb/src/storage`): solo implementa el dominio de observabilidad (`DuckDBStore`, `index.ts:696`; su comentario dice "Use via composition with another store for domains DuckDB doesn't yet cover", `:676-695`). Tablas en `domains/observability/ddl.ts`: `span_events` (`:35`), `metric_events`, `log_events`, `score_events` (`:226`) y `feedback_events` (`:280`). No existen tablas de datasets, experimentos ni resultados en DuckDB; el vínculo con un experimento es la columna `experimentId` (`span_events :46`, `metric_events :130`, `log_events :185`, `score_events :235`, `feedback_events :289`). `score_events`: `scoreId` clave primaria, `timestamp`, `traceId`, `spanId`, `experimentId`, `scoreTraceId`, jerarquía de entidad, contexto, `scorerId`, `scorerVersion`, `source`, `scoreSource`, `score` (DOUBLE, no nulo), `reason` y JSON `tags`, `metadata`, `scope` (`ddl.ts:226-278`). Idempotencia: `INSERT ... ON CONFLICT (scoreId) DO UPDATE` (`domains/observability/scores.ts:75-77`). `feedback_events` añade `reviewStatus` con valor por defecto `needs-review` (`ddl.ts:321`).

LibSQL y Postgres (mismas tablas; el esquema sale de `packages/core/src/storage/constants.ts` y cada adaptador añade índices):

- `mastra_datasets` `constants.ts:596-615` (incluye `candidateKey`, `candidateId`, `scorerIds`, `version`); `mastra_dataset_items` `:617-637`, clave primaria compuesta `(id, datasetVersion)` (`:1128`), con `externalId`, `validTo`, `isDeleted`; `mastra_dataset_versions` `:639-644`; `mastra_experiments` `:647-679`; `mastra_experiment_results` `:681-704`; `mastra_scorers` `:154-199` (con `batchId`, `datasetId`, `datasetItemId`).
- Claves que hacen idempotentes las escrituras: índice único `(experimentId, itemId, attempt)` en resultados (LibSQL `stores/libsql/src/storage/domains/experiments/index.ts:178`, que sustituyó al índice sin `attempt` borrado en `:174`; Postgres `stores/pg/src/storage/domains/experiments/index.ts:246-251`, `unique: true`). `upsertExperimentResult`: `ON CONFLICT("experimentId","itemId","attempt") DO UPDATE` en LibSQL (`:720-762`), `SELECT ... FOR UPDATE` por clave natural seguido de insertar o actualizar en Postgres (`:793-820`). En un conflicto, LibSQL sobrescribe también `status` y `tags` con los del nuevo envío (`:736-737`); interpretación: reenviar un resultado ya revisado borra su estado de revisión salvo que quien llama lo vuelva a enviar (no lo ejecuté). Dataset: índice único `(datasetId, version)` en versiones (LibSQL `datasets/index.ts:126`) e índice no único `(datasetId, externalId, datasetVersion)` (`:114`); la unicidad lógica de `externalId` la impone el plan de identidad en código (G5). Scores: LibSQL guarda con el id suministrado o un UUID y sustituye si coincide el id (`scores/index.ts:290-292`).
- `addExperimentResult` (lo usa el ejecutor nativo) es un INSERT simple (LibSQL `:647-690`): chocaría con el índice único si se repitiera `(experimento, item, attempt)`.
- Cada adaptador implementa además una "barrera de purga" (`#withPurgeBarrier`) en las escrituras de resultados (LibSQL `:653`, `:723`) que no estudié (ver "Sin verificar").

No encontrado: tablas de evaluación en DuckDB; una restricción única de `externalId` en la base de datos.

Sin verificar: MongoDB, MySQL, Spanner, DynamoDB y el resto de adaptadores; el comportamiento de `#withPurgeBarrier`; el detalle de Postgres frente a LibSQL más allá de lo citado.

### G8. Versiones y procedencia

Dónde se escribe cada campo:

- `datasetVersion`: `runExperiment` lo fija a `version ?? datasetRecord.version` (`exp/index.ts:283`) o `null` con datos en línea (`:266`) y lo escribe en la fila (`:444-470`); `startExperimentAsync` y `createExperiment` lo fijan antes (`dataset.ts:451-486`, `:848-870`); cada fila de resultado lleva `itemDatasetVersion` (`index.ts:679-684`, `exp/item.ts:213-216`, `dataset.ts:1084`).
- `agentVersion`: lo trae el llamador en `ExperimentConfig` (`exp/types.ts:276-277`) y se escribe en la fila en `runExperiment` (`index.ts:463`) y en `startExperimentAsync` (`dataset.ts:480`); `resolveTarget` lo usa para cargar esa versión del agente (`resolve-target.ts:20-35`) en la ejecución nativa (`index.ts:349`), en `runExperimentItem` (`item.ts:108-113`) y en el workflow duradero (`workflow.ts:124`). `createExperiment` no lo admite. Quién lo rellena: el diálogo de Studio y el botón "Rerun" (R4); la ruta HTTP (`handlers/datasets.ts:976`, `:1064`); no lo rellenan el trabajador de la CLI (`runtime.ts:534-572`) ni el núcleo por su cuenta.
- `scorerVersions`: `pinStoredScorerVersions` (`exp/scorer.ts:166-181`) solo si hay Editor; lo llaman `runExperiment` (`index.ts:408`) y `Dataset.#pinScorerVersions` (`dataset.ts:187`, desde `:464` y `:856`); se consumen al resolver scorers en `createScorerResolver` (`scorer.ts:111-130`) y se guardan en la fila (`index.ts:464`, `dataset.ts:484`, `:866`). El trabajador de la CLI no usa este campo: pone `scorerVersions` dentro de `metadata` (`runtime.ts:566`) y desactiva la persistencia (`:570`).
- `provenance`: solo es un campo que el llamador aporta en `startExperiment`, `startExperimentAsync` o `createExperiment` (`index.ts:152`, `:453`; `dataset.ts:475`, `:871`; esquema de la ruta `handlers/datasets.ts:1002-1007`); no encontré ningún código (Studio, CLI o núcleo) que lo rellene por su cuenta.
- Agrupación (`experimentSetId`, `comparisonId`, `variantId`, `trialIndex`): igual, la aporta el llamador (`index.ts:449-452`, `dataset.ts:477-479`, `:871-874`).
- Con `agentModel`, el modelo se anota en `metadata.agentModel` (`index.ts:452`, `withAgentModelMetadata`); el span de cada item lleva `experimentId` y el modelo en sus metadatos (`executor.ts:356-368`).

No encontrado: un proceso que calcule un hash o guarde el texto de las instrucciones; un `agentVersion` automático.

Sin verificar: quién rellena `runnerAttestation` (columna presente en `constants.ts:652`); no lo busqué.

### G9. Qué reutiliza u omite trabajo

Búsqueda por comportamiento (llamadores de las funciones que escriben o leen resultados, y consultas previas a ejecutar):

- `listExperimentResults` solo la llaman `dataset.ts:659` (listado), `:1171` (finalizar), `compare.ts:98-99`, `manager.ts:350` y `experiment-traces.ts:36` (borrado de trazas); ninguna antes de ejecutar un item. No hay un `getExperimentResult` en el núcleo de datasets.
- Lo único que se salta es el experimento terminado: `exp/workflow.ts:114` (`prepare` devuelve `[]`), `dataset.ts:955` y `:1057` (rechazo) y `finalizeExperiment` (`:1151`).
- Reanudación: el workflow duradero (`exp/workflow.ts:209-218`: `prepare` → `foreach(runItem, concurrency maxConcurrency)` → `finalize`) vuelve a ejecutar un paso reentregado y converge por el upsert (`item.ts:213`), pero no omite items que ya tienen fila: `prepare` devuelve todos los items de la versión (`:148`) y `runItem` llama a `runExperimentItem`, que vuelve a ejecutar objetivo y scorers. Un fallo de paso marca el experimento `failed` (`:62-82`). El modo nativo no tiene reanudación.
- Deduplicación por clave de contenido: solo en items del dataset (`externalId`, G5), no en resultados ni en llamadas al modelo.
- Cachés: ninguna de respuestas del modelo ni de scores. Las coincidencias de "cache" en `packages/core/src/llm` son de tokens de autenticación de Azure (`llm/model/gateways/azure.ts:372-410`, `:482-492`); `packages/_llm-recorder` es un paquete interno de pruebas.
- Estimación previa o "ya ejecutado": ninguna; `startExperiment` no admite subconjunto (`exp/types.ts:296-303`).
- Reutilización de resultados entre experimentos: `compare.ts:98-106` lee ambos lados del almacenamiento; ningún camino copia resultados de uno a otro.

No encontrado: caché, memoización, reanudación sobre filas existentes, clave de deduplicación de ejecuciones, "ya ejecutado" ni estimación de coste previa.

Sin verificar: no leí `durable.ts` entero (99 líneas, usado desde `dataset.ts:488-499`), ni el motor de workflows evented, que podría reintentar pasos por su cuenta.

### No encontrado (esta sección)

- Productor de `judge.cost` en `packages/core`.
- Ruta de servidor, CLI o hook que devuelva las estadísticas por scorer de `analytics/compare.ts`.
- Llamador de `scoreTraceBatch`, o de `datasetItemId` en puntuación de trazas, dentro de este repositorio.
- Tablas de datasets, experimentos o resultados en DuckDB.
- Caché, deduplicación o reanudación sobre resultados ya escritos en experimentos.
- Código que rellene `provenance`, `runnerAttestation` o `agentVersion` de forma automática.

### Sin verificar (esta sección)

1. No ejecuté nada: ni Mastra, ni Studio, ni los adaptadores, ni los scorers.
2. Adaptadores de almacenamiento distintos de DuckDB, LibSQL y Postgres; la barrera de purga; el orden de `listExperimentResults` por adaptador.
3. `p-map` y el motor de workflows evented (comportamiento ante rechazos y reintentos de pasos), deducidos solo de su uso.
4. Quién consume `scoreTraceBatch` fuera de este repositorio y quién rellena `runnerAttestation`.
5. Las páginas servidas de mastra.ai siguen sin contrastarse más allá de lo dicho en el primer "Sin verificar"; las secciones 1 a 10 y R1 a R8 conservan sus propias limitaciones salvo las marcadas como resueltas.
6. `multi-turn-judge`: sigue sin leerse su código frente a la descripción de la documentación.
