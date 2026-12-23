# Observabilidad de Mastra por dentro

**Conclusión:** Mastra sirve como referencia de diseño para la trazabilidad de sugerencias del hub, no como dependencia. Su paquete de observabilidad no se puede importar sin `@mastra/core`, y la parte que más nos interesa (feedback y puntuaciones) no funciona sobre SQLite con su propio código: solo existe en los almacenes DuckDB, Postgres, ClickHouse y en memoria.

Este informe describe cómo está construida la observabilidad de Mastra, leída directamente en su código. No propone un diseño para el hub ni toma decisiones: la última sección de cada parte señala qué encaja con nuestro caso y qué sobra, como material para decidir después.

## Alcance y método

- **Fuente:** el repositorio `mastra-ai/mastra` en el commit `2e1c7acc` (17 de diciembre de 2026), paquete `@mastra/observability` v1.25.3, y la documentación incluida en el propio repositorio.
- **Método:** lectura del código, sin ejecutar, instalar ni compilar nada. Las citas tienen la forma `ruta:línea`, relativas a la raíz del repositorio de Mastra.
- **Límites:** lo marcado como «(inferido)» no se leyó directamente. Cada parte termina con sus dudas abiertas. No se midió el peso real de importar `@mastra/core` ni se probó nada en ejecución.
- **Licencia:** todo el código de observabilidad, los almacenes y los evals es Apache-2.0. Las carpetas `ee/` tienen licencia empresarial y no contienen código de observabilidad. Los fragmentos citados aquí son de Mastra.
- **Caso de referencia del hub:** una llamada al modelo devuelve varias sugerencias de corrección; el autor acepta o rechaza cada una por separado, quizá minutos después; más adelante se quiere evaluar un cambio de prompt sobre esos casos guardados.

## Lo esencial

### Cómo está construido

- **Modelo propio, no OpenTelemetry.** Los spans son de Mastra, con identificadores hexadecimales compatibles con OTel y un puente para exportar. Hay 34 tipos de span, pero solo cuatro tienen entrada y salida tipadas (parte 1).
- **El contexto viaja como argumento.** Cada llamada recibe un `tracingContext` explícito, y `getOrCreateSpan` es el único punto que decide si un span es raíz o hijo. `AsyncLocalStorage` solo se usa para los logs y para anidar con OpenTelemetry (parte 2).
- **Una llamada al modelo produce varios spans.** `MODEL_GENERATION` contiene pasos, inferencias y fragmentos del stream. Como entrada guarda los mensajes normalizados, no el prompt ya renderizado (parte 2).
- **Los exportadores reciben eventos de inicio, actualización y fin.** El que escribe en el almacén acumula eventos y los vuelca por cantidad o por tiempo, con reintentos a 500, 1000, 2000 y 4000 ms. El buffer no tiene tope duro: los eventos solo se pierden si se agotan los reintentos (parte 3).
- **En SQLite, un span es una fila.** La tabla `mastra_ai_spans` se escribe con `INSERT OR REPLACE` y guarda los campos JSON con `jsonb()`. En DuckDB, en cambio, se guardan eventos y el span se reconstruye al leer (parte 3).

### Lo que toca al caso del hub

- **El feedback apunta a una traza o a un span, nada más fino.** «El autor aceptó la sugerencia 3 de 7» no tiene destino propio: habría que codificarlo en `sourceId` y `metadata`, y el filtro de consulta no busca por esos campos (parte 4).
- **El feedback se puede corregir.** Existen reemplazo, cambio de estado de revisión y borrado, así que un autor que cambia de opinión cabe en el modelo (partes 3 y 4).
- **Al guardar se recorta sin avisar.** Cada campo se limita a 128 × 1024 caracteres por cadena, 50 elementos por lista, 50 claves por objeto y 8 niveles de profundidad. Una respuesta con más de 50 sugerencias quedaría truncada (parte 1).
- **La redacción de datos sensibles no protege el texto.** El filtro oculta por nombre de campo (password, token y similares), no por contenido. El texto del manuscrito se guardaría tal cual (parte 2).
- **Se pueden puntuar trazas ya guardadas.** `scoreTraces` carga una traza del almacén, elige un span y le pasa su entrada y salida a un scorer. Es lo más cercano a «evaluar sobre datos registrados» (parte 4).
- **Los experimentos admiten ejecuciones hechas fuera.** En el modo de ingesta, quien llama ejecuta los casos por su cuenta y entrega salida, traza y puntuaciones. Encaja con probar un prompt nuevo sobre casos guardados (parte 4).
- **No hay versión de prompt para prompts definidos en código.** El versionado solo existe para agentes guardados desde su editor. Las etiquetas de los experimentos son texto libre (parte 4).

### Correcciones a la primera pasada

La primera lectura, más superficial, dejó tres afirmaciones que esta corrige:

- Se puede crear una instancia de trazas y abrir spans sin construir `Mastra`; los tests del repositorio lo hacen. Lo que no se puede es importar el paquete sin `@mastra/core`.
- El contexto no se propaga por `AsyncLocalStorage`, sino por argumento explícito.
- Las tablas de feedback y puntuaciones de DuckDB no son solo de inserción: tienen clave primaria, actualizan en caso de conflicto y permiten cambiar el estado de revisión.

## 1. Modelo de datos y ciclo de vida del span

Todas las rutas son relativas a la raíz del repositorio `mastra-ai/mastra`. Todo lo descrito sale de leer el código; no se ejecutó nada. Cuando el código y la documentación (`docs/src/content/en/docs/observability/`) coinciden no se repite; no encontré ninguna contradicción relevante en esta parte. Lo que no está leído directamente va marcado "(inferido)".

Abreviaturas de rutas, solo para no repetirlas en cada cita:

- `TR` = `packages/core/src/observability/types/tracing.ts`
- `CO` = `packages/core/src/observability/types/core.ts`
- `SB` = `observability/mastra/src/spans/base.ts`
- `SD` = `observability/mastra/src/spans/default.ts`
- `IB` = `observability/mastra/src/instances/base.ts`

### 1.1 Tipos de span y atributos

`SpanType` es un enum de 34 valores (`TR:44-136`), uno de ellos obsoleto (`SKILL_RESOLUTION`, `TR:128`). Cada tipo se enlaza con una interfaz de atributos mediante `SpanTypeMap` (`TR:1053-1091`). Todas extienden `AIBaseAttributes`, que solo trae `internalUsage?: UsageStats` (`TR:147-159`). Los atributos son los datos estructurados y consultables del span; el contenido libre va en `input`/`output`.

Resumen por familias (todos los campos son opcionales salvo los marcados):

- **Agente:** `AGENT_RUN` (`TR:164`): `conversationId`, `instructions`, `prompt`, `availableTools`, `maxSteps`, `resolvedVersionId`, `model`, `provider`, `signal`, `tripwireAbort`, `completionStartTime`, `timeToFirstTokenMs`. `AGENT_SIGNAL` (`TR:753`) es un span de evento (sin duración).
- **Modelo (cuatro niveles):**
  - `MODEL_GENERATION` (`TR:323`): `model`, `provider`, `tools`, `resultType`, `usage`, `usageIncomplete`, `serviceTier`, `costContext`, `parameters`, `streaming`, `finishReason`, `completionStartTime`, `timeToFirstTokenMs`, `responseModel`, `responseId`, `serverAddress`, `serverPort`.
  - `MODEL_STEP` (`TR:386`): `stepIndex`, `model`, `usage`, `finishReason`, `isContinued`, `warnings`.
  - `MODEL_INFERENCE` (`TR:422`): lo anterior más `parameters`, `providerOptions`, `availableTools`, `tools`, `toolChoice`, `responseFormat`. Envuelve solo la llamada al proveedor.
  - `MODEL_CHUNK` (`TR:479`): `chunkType`, `sequenceNumber`.
- **Herramientas:** `TOOL_CALL` (`TR:489`, con `mocked`), `CLIENT_TOOL_CALL` (`TR:509`), `PROVIDER_TOOL_CALL` (`TR:526`), `MCP_TOOL_CALL` (`TR:540`, `mcpServer` obligatorio), `MCP_SERVER_REQUEST` (`TR:557`, con `callerTraceparent`/`callerTracestate`).
- **Workflow:** `WORKFLOW_RUN`, `WORKFLOW_STEP`, `WORKFLOW_CONDITIONAL`, `WORKFLOW_CONDITIONAL_EVAL`, `WORKFLOW_PARALLEL`, `WORKFLOW_LOOP`, `WORKFLOW_SLEEP`, `WORKFLOW_WAIT_EVENT` (`TR:767-880`).
- **Procesadores, memoria, workspace, skills:** `PROCESSOR_RUN`, `MEMORY_OPERATION`, `WORKSPACE_ACTION`, `SKILL_ACTION`. Los cuatro comparten `ProcessorPipelineAttributes` (`TR:692`).
- **Evaluación:** `SCORER_RUN`, `SCORER_STEP`, `CLASSIFIER_EVALUATION` (`TR:219-253`).
- **RAG y grafos:** `RAG_INGESTION`, `RAG_EMBEDDING`, `RAG_VECTOR_OPERATION`, `RAG_ACTION`, `GRAPH_ACTION` (`TR:936-1050`).
- **`GENERIC`** (`TR:1077`): solo `AIBaseAttributes`. Es el span "libre"; los datos propios van en `metadata`, `input`, `output`.

`UsageStats` (`TR:292-301`) es `{ inputTokens, outputTokens, inputDetails, outputDetails }`, con desgloses de caché y razonamiento.

`input` y `output` solo están tipados para cuatro tipos (`SpanInputMap`/`SpanOutputMap`, `TR:1352-1366`): `AGENT_RUN`, `MODEL_GENERATION`, `MODEL_STEP`, `MODEL_INFERENCE`. El resto es `any`. Para `MODEL_GENERATION`, el input es `{ messages, schema? }` y el output `{ text, object, reasoning, toolCalls, … }` (`TR:1158-1189`).

Hay además un campo de resultado nativo, común a todos los spans (`SpanOutcomeFields`, `packages/core/src/observability/types/outcome.ts:96`): `outcome` (`success|error|abort|interrupted|suspend|limit|blocked|unknown`, `outcome.ts:2-10`), `stopReason` y `stopReasonContext`.

### 1.2 Forma del span: en memoria frente a exportado

Definición base compartida por todas las variantes (`TR:1431-1475`, recortada):

```ts
interface BaseSpan<TType extends SpanType> extends SpanOutcomeFields {
  id: string;  traceId: string;  name: string;  type: TType;
  entityType?: EntityType; entityId?: string; entityName?: string;
  startTime: Date;  endTime?: Date;
  attributes?: SpanTypeMap[TType];
  metadata?: Record<string, any>;
  tags?: string[];                       // solo válidas en spans raíz
  input?: SpanInput<TType>;  output?: SpanOutput<TType>;
  inputPreview?: string | null; outputPreview?: string | null; errorPreview?: string | null;
  errorInfo?: SpanErrorInfo;             // { message, id?, name?, stack?, domain?, category?, details? }
  requestContext?: Record<string, any>;  // "Snapshot of the RequestContext"
  isEvent: boolean;                      // punto en el tiempo: endTime === startTime
  links?: SpanLink[];                    // { traceId, spanId } hacia otros traces
}
```

- **Span vivo** (`Span<TType>`, `TR:1477`): añade `isInternal`, `tracingPolicy`, `parent` (referencia al objeto padre), `observabilityInstance`, `traceState`, y los métodos `end`, `endTree`, `error`, `update`, `createChildSpan`, `createEventSpan`, `exportSpan`, `snapshot`, `executeInContext`. La implementación es `BaseSpan` (`SB:232`) con `DefaultSpan` (`SD:60`) y `NoOpSpan` (`observability/mastra/src/spans/no-op.ts:15`).
- **Span exportado** (`ExportedSpan`, `TR:1695`, sobre `SpanData`, `TR:1654`): sin referencias a objetos. Cambia `parent` por `parentSpanId` y añade `externalParentSpanId`, `resumedFromSpanId`, `isRootSpan`, `errorCount`, `model`/`provider` (se rellenan al exportar desde `attributes`, solo si ambos son strings no vacíos, `SB:118-121`), `timeToFirstTokenMs`, `nestedUnderParent`, `serviceName`, `entityVersionId` y el linaje de entidad (`parentEntity*`, `rootEntity*`). Solo trae `isInternal: true` si lo es.
- **Snapshot** (`SpanSnapshot`, `TR:1731`): el exportado más `traceState`, `errorOccurrenceIds`, `ownEntityVersionId`. Sirve para `rebuildSpan()` en ejecución durable.
- **Span recuperado** (`RecordedSpan`, `TR:1882`): `SpanData` más `parent`/`children` y `addScore`/`addFeedback`. Es el objeto que se hidrata desde almacenamiento (`observability/mastra/src/recorded.ts`, no leído en detalle).

`exportSpan` (`SB:791-840`) construye un objeto nuevo pero **no clona** `attributes`, `metadata`, `input`, `output`: entrega las referencias del span (inferido: es seguro porque `update` reemplaza `this.attributes` por un objeto nuevo en vez de mutarlo, `SD:257-262`; la excepción es `applyUsageRollup`, `IB:1092-1093`, que sí muta el `attributes` del ancestro).

### 1.3 IDs, padre/hijo y raíz

- **traceId:** 16 bytes aleatorios de `globalThis.crypto.getRandomValues`, a hex de 32 caracteres; si falla, cae a `Math.random` (`SD:285-314`).
- **spanId:** 8 bytes, 16 hex (`SD:301-305`).
- **IDs externos aceptados:** un `traceId` propio se acepta con 1–32 hex (`SD:319-321`), un `spanId`/`parentSpanId` con 1–16 hex, sin distinguir mayúsculas (`SD:326-328`). Uno inválido se descarta con `console.error` y se genera otro (`SD:330-340`, `SD:107-124`). No se rellena con ceros: un traceId propio de 8 hex queda de 8 hex. Los `links` son más estrictos: exactamente 32/16 hex en minúscula y no todo ceros (`SB:171-176`).
- **Spans reconstruidos:** si vienen `spanId` y `traceId` se usan tal cual, sin validar (`SD:67-78`).
- **Puente (bridge):** si hay `bridge` y el span no es interno ni excluido, los IDs los da `bridge.createSpan(options)` (`SD:80-94`). Esto permite usar IDs de OpenTelemetry.
- **Hijo:** `traceId = parent.traceId`, `parentSpanId = parent.id` (`SD:97-102`).
- **Raíz:** no tiene `parent`. `isRootSpan` es `restoredIsRootSpan ?? !this.parent` (`SB:589-591`). Una raíz puede traer `parentSpanId` (padre Mastra, p. ej. el span suspendido al que se reanuda) y `externalParentSpanId` (padre de otro sistema de tracing) (`SB:296-299`).
- **Padre exportado:** `getParentSpan` salta ancestros excluidos (`excludeSpanTypes`) y, salvo `includeInternalSpans`, los internos, para que ningún `parentSpanId` apunte a un span que no se exporta (`SB:603-612`, `SB:635-646`). Si todos los ancestros caen, el span se exporta con el `parentSpanId` de la raíz, pero conserva `isRootSpan: false` (inferido de `SB:589` y `SB:635-646`: queda "huérfano" en la raíz y, como las tags solo se exportan con `isRootSpan`, `SB:838`, se perderían).
- **Entidad:** `entityType/Id/Name` se hereda del ancestro no interno más cercano si no se indica (`SB:397-401`).

### 1.4 Eventos, links, tags y metadata

- **Evento frente a span:** un evento tiene `isEvent: true`, no tiene `input` (solo `output`), y `endTime = startTime` desde el constructor (`SB:381-385`, `SB:426-430`). `startSpan` solo emite `SPAN_ENDED` para él, sin `SPAN_STARTED` (`IB:347-349`). `end()` y `update()` sobre un evento son no-ops silenciosos (`SD:128-130`, `SD:232-234`). Se crea con `createEventSpan` (`SB:571-573`). Los avisos "End event is not available…" de `IB:683-686` parecen inalcanzables, porque los eventos no pasan por `wireSpanLifecycle` (`IB:347-355`; inferido).
- **Links:** `links?: SpanLink[]`. Se filtran al construir y otra vez al exportar, porque pueden cambiar tras empezar (`SB:395`, `SB:797`). Los inválidos se descartan sin aviso, y solo se copian `traceId` y `spanId`. Un link no une trazas: "each trace keeps its own root and summary" (`TR:1421-1424`).
- **Tags:** solo en spans sin padre; en un hijo se ignoran (`SB:394`). Se guardan por referencia, sin `deepClean`, sin deduplicar y sin límite (código leído; no hay validación). Al exportar solo salen en la raíz y no si la ejecución va anidada (`nestUnderParent`) (`SB:838`).
- **Metadata:** el hijo hereda por copia el metadata completo del padre y el propio gana en caso de choque (`mergeMetadata`, `observability/mastra/src/spans/metadata.ts:64-83`, usado en `SB:372-375`). Después pasa por `deepClean`. En la raíz, `tracingOptions.metadata` gana sobre el del span; una clave con valor `undefined` no borra la otra (`IB:269-272`, `stripUndefined`, `metadata.ts:35`). Se inyecta `environment` en la raíz si nadie lo dio (`IB:284-286`).
- **Metadata con significado especial:** `getCorrelationContext` (`SB:716-788`) promueve estas claves de metadata (solo si son string) a campos de correlación: `userId`, `organizationId`, `resourceId`, `runId`, `sessionId`, `threadId`, `requestId`, `environment`, `source`, `serviceName`, `experimentId`. `entityVersionId` también se lee de metadata (`SB:402`).

### 1.5 Ciclo de vida: crear, actualizar, terminar, fallar

**Crear** (`IB:241-358`, `startSpan`):

1. Si hay `parent` y es un `NoOpSpan`, el hijo también es `NoOpSpan`. Si no hay padre se decide el muestreo (`shouldSample`, `IB:725-749`: `always`, `never`, `ratio`, `custom`). Una decisión negativa devuelve `NoOpSpan` con id `'no-op'` y traceId `'no-op-trace'` (`observability/mastra/src/spans/no-op.ts:20-23`). El muestreo es por traza completa.
2. Se calcula `TraceState` (`{ requestContextKeys, hideInput?, hideOutput?, nestedUnderParent? }`, `TR:2212`) una vez en la raíz; los hijos lo heredan (`IB:261-267`, `IB:754-780`).
3. Se mezcla el metadata y se extraen claves del `RequestContext` (ver 1.8).
4. Se construye `DefaultSpan` y, si no es evento, se envuelve su ciclo de vida y se emite `SPAN_STARTED` (`IB:351-354`).

**Validación:** el código casi no lanza. `name` y `type` no se validan en ejecución (solo TypeScript). Un id inválido se ignora con `console.error`. Un `startTime` anterior se respeta. La única validación con excepción es el esquema Zod del `Observability`, no del instancia (ver 1.8).

**Actualizar** (`SD:231-264`): aplica `outcome/stopReason`, cambia `name`, **fusiona** `metadata` y `attributes` (`{...viejo, ...deepClean(nuevo)}`, reemplazo superficial por clave) y **reemplaza** `input` y `output`. No comprueba `endTime`: se puede llamar a `update` tras `end`, y el wrapper emitiría igualmente `SPAN_UPDATED` (`IB:708-715`; el almacenamiento tiene un motivo de descarte `span-not-updatable` para eso, `CO:186-189`).

**Terminar** (`SD:127-167`): ignora si ya terminó o es evento. `endTime` = el indicado o `new Date()`, nunca anterior a `startTime` (`SD:141-144`). Acepta `output`, `attributes`, `metadata` (no `input`). Si `endTree: true` cierra antes los descendientes abiertos (`SB:499-558`); `endTree()` además les reenvía opciones, y un `abort`/`interrupted`/`limit+timeout` marca a los hijos como `interrupted`.

**Fallar** (`SD:169-229`): `error({ error, endSpan = true, endTree?, attributes?, metadata? })`. Construye `errorInfo` con `deepClean`, usando `id/category/domain/details` si es `MastraError` y añadiendo `statusCode`, `url` (sin query string) y `responseBody` si es un `APICallError` de AI SDK (`SD:20-58`). **No deriva `outcome` del error**: solo guarda el que se le pase (`SB:477`, comentario "never derive results from payloads/errors"). Después llama a `end()`, o a `update({})` si `endSpan: false`.

**Mecánica de eventos:** `wireSpanLifecycle` (`IB:666-716`) reemplaza `span.end` y `span.update` en la propia instancia (monkey-patching) por wrappers que llaman al original y luego emiten. Como `error()` llama `this.end()`/`this.update()`, hereda el wrapper. La subclase no emite nada por sí misma: el comentario "Tracing events automatically handled by base class" lo confirma (`SD:166`).

### 1.6 Serialización de `input`/`output`

Todo valor entra por `deepClean` (`observability/mastra/src/spans/serialization.ts:286-588`) al construir y en cada `update`/`end`. Eso incluye `attributes`, `metadata`, `input`, `output`, `errorInfo`, `requestContext` y `stopReasonContext`. Es una copia con límites, no una copia fiel. Límites por defecto (`serialization.ts:42-48`), configurables con `serializationOptions` (`CO:456`, validados como enteros positivos en `config.ts:253`):

```ts
export const DEFAULT_DEEP_CLEAN_OPTIONS: DeepCleanOptions = Object.freeze({
  keysToStrip: [],
  maxDepth: 8,
  maxStringLength: 128 * 1024, // 128KB - sufficient for large LLM prompts/responses
  maxArrayLength: 50,
  maxObjectKeys: 50,
});
```

Comportamiento, leído en `serialization.ts`:

- **Strings largos:** se cortan a `maxStringLength` y se añade `…[truncated]`. El corte nunca parte un par sustituto UTF-16, para evitar el error 22P02 de PostgreSQL (`:81-90`).
- **Arrays:** los primeros 50 elementos más una cadena `"[…N more items]"` (`:463-479`). `Set` se convierte en array con el mismo límite (`:443-461`).
- **Objetos:** 50 claves; el resto se resume en `__truncated: "N more keys omitted"` (`:573-575`). `Map` pasa a `{ __type: 'Map', __map_entries: [...] }` con el mismo límite (`:403-441`).
- **Profundidad:** más de 8 niveles devuelve `'[MaxDepth]'` (`:304-306`).
- **Referencias circulares:** se detectan solo si el objeto es ancestro de sí mismo (no una referencia compartida) y dan `'[Circular]'` (`:337-344`).
- **Otros tipos:** `Date` se conserva; `bigint` pasa a `"123n"`; funciones a `'[Function]'`; símbolos a texto; `Buffer`/vistas tipadas/`ArrayBuffer` a marcadores con la longitud; `Error` a `{ name, message, stack, cause }` (la `cause` se limpia recursivamente) (`:318-401`, `:481-494`).
- **Claves eliminadas:** `logger`, `tracingContext` (si parece un contexto) y funciones llamadas `execute`/`validate` (`:29-32`, `:183-197`).
- **Gancho propio:** si el objeto tiene `serializeForSpan()` se usa su resultado (`:496-510`). El `RequestContext` lo implementa y convierte valores no planos en `"[tipo]"` (`packages/_internal-core/src/request-context/index.ts:664-685`).
- **JSON Schema:** un objeto que parece JSON Schema se devuelve **por referencia, sin recorrer** (`:512-524`).
- **Robustez:** cada lectura de propiedad va en `try/catch`; un getter que lanza produce `"[mensaje]"` en esa clave.

No hay límite al tamaño total: la cabecera del archivo habla de "total output size" (`:1-5`), pero el código solo impone los límites por campo anteriores (no encontré un tope global; el máximo teórico es el producto de los límites, inferido). Los eventos no-traza (log, métrica, score, feedback) reciben el mismo `deepClean` en el bus (`observability/mastra/src/bus/observability-bus.ts:43-61`).

Con `hideInput`/`hideOutput` (del `TraceState`) el span conserva los datos en memoria y los omite solo en `exportSpan`. Además, `errorInfo` se redacta: se conservan id, nombre, dominio, categoría y marcos de pila, y el mensaje pasa a `[REDACTED]` (`SB:35-69`, `SB:815-818`).

### 1.7 Cuándo se notifica a los exportadores

El instance emite tres tipos (`TracingEventType`, `TR:2330-2337`), cada uno con `{ type, exportedSpan }`:

| Transición | Evento | Dónde |
|---|---|---|
| Span normal creado | `SPAN_STARTED` | `IB:922-928` |
| `update()`, o `error({ endSpan: false })` | `SPAN_UPDATED` | `IB:998-1004` |
| `end()`, o `error()` con `endSpan` por defecto | `SPAN_ENDED` | `IB:935-978` |
| Span de evento creado | solo `SPAN_ENDED` | `IB:347-349` |
| `NoOpSpan` o interno no exportado | ninguno | `IB:873-875` |

Antes de cada emisión, `getSpanForExport` (`IB:872-894`) aplica en este orden: descartar si no es válido; descartar si es interno (salvo `includeInternalSpans`); descartar si el tipo está en `excludeSpanTypes`; pasar por los `spanOutputProcessors`; llamar a `exportSpan`; aplicar `spanFilter`. Si `spanFilter` lanza, el span **se conserva** (`IB:884-891`). Los procesadores deben devolver la **misma instancia** o `undefined`; una copia se descarta con error (`IB:851-856`).

Entrega: `ObservabilityBus.emit` (`observability-bus.ts:164-182`) recorre los exportadores y llama a `routeToHandler` (`bus/route-event.ts:52-`), que invoca `onTracingEvent` (o `exportTracingEvent` como respaldo). La llamada es **síncrona dentro de `span.end()`**; si el handler devuelve promesa se registra para `flush()` y sus rechazos se capturan y registran. Un handler que lanza no afecta a los demás. El bus no encola: "individual exporters own their own batching strategy" (`bus/base.ts:10-11`).

`SensitiveDataFilter` (procesador por defecto) **muta in situ** el span vivo en cada evento: reasigna `attributes`, `metadata`, `input`, `output`, `errorInfo`, `stopReasonContext` y `requestContext` (`span_processors/sensitive-data-filter.ts:125-135`). Por tanto la redacción también afecta a lo que queda en memoria (inferido).

### 1.8 Configuración: `Observability`, instancias, registro y selector

`ObservabilityRegistryConfig` (`CO:547`, versión local en `observability/mastra/src/config.ts:192`) tiene: `default?: { enabled }` (obsoleto), `configs?: Record<string, config | instancia>`, `configSelector?` y `sensitiveDataFilter?: boolean | opciones` (`config.ts:223`).

Cada instancia (`ObservabilityInstanceConfig`, `CO:486`) admite: `serviceName`, `sampling`, `exporters`, `spanOutputProcessors`, `bridge`, `includeInternalSpans`, `excludeSpanTypes`, `spanFilter`, `requestContextKeys`, `serializationOptions`, `cardinality`, `logging { enabled, level }` y `retainStorageExporterOnPlatform`.

- **Validación:** el constructor de `Observability` (`observability/mastra/src/default.ts:77-132`) valida con Zod (`observabilityRegistryConfigSchema`, `config.ts:348`) y por instancia con `observabilityConfigValueSchema` (`config.ts:322`); lanza `MastraError` con id `OBSERVABILITY_INVALID_CONFIG`/`OBSERVABILITY_INVALID_INSTANCE_CONFIG`. Exige `serviceName` no vacío y "at least one exporter or a bridge" (`config.ts:308-314`). `BaseObservabilityInstance` no valida nada: un `DefaultObservabilityInstance` construido directamente no pasa por ese esquema.
- **Valores por defecto de la instancia** (`IB:138-152`): `sampling` `ALWAYS`, `includeInternalSpans: false`, `requestContextKeys: []`, `spanOutputProcessors: []`, `retainStorageExporterOnPlatform: false`.
- **Qué hace `default: { enabled: true }`** (`default.ts:150-169`, avisa de obsolescencia): crea una instancia `'default'` con `serviceName: 'mastra'`, muestreo `ALWAYS`, exportadores `MastraStorageExporter` y `MastraPlatformExporter`, y el filtro de datos sensibles, y la registra como predeterminada.
- **Filtro de datos sensibles:** activo por defecto (`sensitiveDataFilter ?? true`, `default.ts:135`). Se añade **al final** de `spanOutputProcessors`, salvo que ya haya uno; a instancias preconstruidas solo se avisa (`default.ts:171-207`). Campos por defecto: `password`, `token`, `secret`, `apikey`, `authorization`, `jwt`, `ssn`, etc. (`sensitive-data-filter.ts:93-110`).
- **Registro** (`observability/mastra/src/registry.ts`): mapa nombre → instancia. `register` lanza si el nombre existe (`:25-27`). Es predeterminada la primera, o la marcada. En `Observability`, la primera de `configs` es la predeterminada si no hay `default.enabled` (`default.ts:210`). `unregister` promueve la siguiente (`:77-87`).
- **Selector:** `ConfigSelector = (options, availableConfigs) => string | undefined` (`CO:574`). `getSelected` lo consulta y, si el nombre no existe o devuelve `undefined`, cae al predeterminado (`registry.ts:61-72`). `getOrCreateSpan` lo invoca con el `requestContext` (`packages/core/src/observability/utils.ts:236`).
- **`requestContextKeys` hacia metadata:** las claves se fusionan (configuradas + las de `tracingOptions`, sin duplicados) en `TraceState` al crear la raíz (`IB:754-780`). En cada `startSpan`, `extractKeys` (`IB:809-834`) lee cada clave del `RequestContext`; admite notación de puntos (`user.id`), y el resultado se mezcla con el metadata explícito, que gana (`IB:785-804`). Por separado, el span guarda un snapshot completo del `RequestContext` en `requestContext` (`SB:422-424`) si no está vacío.
- **`setMastraContext`** (`default.ts:222-259`) inicializa los exportadores con `init({ mastra, config, emitDropEvent })` y propaga el entorno.

### 1.9 Spans internos frente a externos

"Interno" significa "propio de la operación de Mastra". Se decide por `tracingPolicy.internal`, un campo de bits (`InternalSpans`: `NONE`, `WORKFLOW=1`, `AGENT=2`, `TOOL=4`, `MODEL=8`, `ALL=15`, `TR:2176-2191`). `isSpanInternal` (`SB:127-165`) lo compara con el tipo del span; un tipo fuera de esos grupos nunca es interno. Mastra lo usa en sus propios workflows de procesadores y ejecución (`packages/core/src/agent/agent.ts:3046`, `.../prepare-stream/index.ts:249`) y en procesadores como moderación (`InternalSpans.ALL`, `.../processors/moderation.ts:190`). Es un mecanismo del que el usuario no depende salvo que cree workflows propios.

Efectos:

- **Exportación:** no se exportan salvo `includeInternalSpans: true` (`IB:874`, `IB:1127`). Tampoco se envuelven (`IB:673`) salvo `MODEL_GENERATION`, que necesita el wrapper para trasladar su consumo.
- **Memoria:** un span "excluido" (`excludeSpanTypes`, interno o `NoOpSpan`) no guarda `input`/`output`/`errorInfo`/`requestContext` y su `attributes` queda `{}` (`SB:363-420`). Metadata sí se conserva porque la correlación la usa.
- **Costes:** el uso de tokens de un `MODEL_GENERATION` interno se suma al `attributes.internalUsage` del ancestro exportado más cercano (`IB:1013-1100`).
- **Métricas:** las métricas de duración y tokens se emiten aunque el tipo esté en `excludeSpanTypes` (`IB:939-962`), pero no para spans internos ocultos.
- **Parentesco:** `getParentSpan` los salta (1.3).

### 1.10 Logs y métricas dentro de la observabilidad

Ambos son implementación real, no solo tipos, y se correlacionan con la traza por `traceId`/`spanId`.

- **Contexto de correlación:** `CorrelationContext` (`CO:49-76`) agrupa entidad, padre, raíz, `userId`, `runId`, `threadId`, `environment`, `serviceName`, `experimentId`, `tags`. Cada span lo construye (`SB:716`).
- **Logs:** `LoggerContext` (`debug|info|warn|error|fatal`) y `ExportedLog { logId, timestamp, traceId?, spanId?, level, message, data?, correlationContext?, metadata? }` (`types/logging.ts:18-60`). `LoggerContextImpl` (`context/logger.ts`) congela el metadata con `structuredClone`, descarta por debajo de `minLevel` (por defecto `'warn'`, `context/logger.ts:90`) y emite un `LogEvent` por el bus. `getLoggerContext` devuelve un contexto nulo si `logging.enabled === false` (`IB:581-602`). El `spanId` se resuelve al span exportable más cercano (`ids.ts:66-71`). Para loggers del framework hay un camino de doble escritura (`packages/core/src/logger/dual-logger.ts`) que reenvía al logger correlacionado por `AsyncLocalStorage` (`context-storage.ts:15-18`).
- **Métricas:** `MetricsContext.emit(name, value, labels?, { costContext, usageId })` (`types/metrics.ts:54`). `MetricsContextImpl.emit` (`context/metrics.ts:72-97`) descarta valores no finitos o negativos, filtra etiquetas con `CardinalityFilter` (bloquea `trace_id`, `user_id`, `thread_id`… y valores con forma de UUID, `metrics/cardinality.ts`) y emite `MetricEvent` con `metricId`, `traceId`, `spanId`. Las métricas automáticas salen de cada span terminado (`emitAutoExtractedMetrics`, `metrics/auto-extract.ts:71-74`): `mastra_{agent,tool,workflow,model,processor}_duration_ms` con la etiqueta `status: ok|error` y, para `MODEL_GENERATION`/`CLASSIFIER_EVALUATION`, trece métricas de tokens (`TokenMetrics`, `types/metrics.ts:21-35`) con coste estimado. La estimación usa una tabla de precios embebida (`metrics/pricing-data.json`, unos 2 MB) y `metrics/estimator.ts`.
- **Scores y feedback** también viajan por el mismo bus (`ObservabilityEvent`, `CO:171-178`). No los cubro aquí.

### 1.11 Viabilidad standalone (lectura de código, no ejecutado)

Cadena mínima para crear un span sin `Mastra`, `Agent` ni `Workflow`:

1. `new DefaultObservabilityInstance({ serviceName, name, exporters: [mi exportador] })` (`instances/default.ts:6-15`). Los tests del propio repositorio lo hacen así, sin `Mastra` (`observability/mastra/src/tracing.test.ts:155-163`, `instances/base.test.ts:34-41`).
2. El constructor base extiende `MastraBase`, que solo instancia un `ConsoleLogger` (`packages/_internal-core/src/base/MastraBase.ts:22`). Crea `ObservabilityBus`, `CardinalityFilter`, registra exportadores y llama a `bridge.init` si hay puente (`IB:129-181`). No necesita `Mastra`.
3. `instance.startSpan({ type: SpanType.GENERIC, name, input, metadata })` devuelve un `DefaultSpan`; `span.end({ output })` notifica al exportador. Los hijos se crean con `span.createChildSpan(...)`.
4. Un exportador mínimo implementa `ObservabilityExporter` (`CO:629`): `name`, `exportTracingEvent` (o `onTracingEvent`), `flush`, `shutdown`.

Qué **no** hace falta: `Mastra`, `Observability` (el registro), `Agent`, `Workflow`. `Mastra` aparece solo como tipo en `Observability.setMastraContext` y `GetOrCreateSpanOptions.mastra`. Sin `setMastraContext` el entorno queda `undefined`, y los exportadores que dependan de `init({ mastra })` (almacenamiento propio de Mastra) no se inicializan solos. La ruta `getOrCreateSpan` sí exige `mastra.observability` (`packages/core/src/observability/utils.ts:235-236`), pero se puede evitar llamando a `instance.startSpan` directamente.

**Imports en tiempo de ejecución desde `@mastra/core`** (excluyendo archivos de test; obtenidos revisando todos los `import` no `type` de `observability/mastra/src`):

- `@mastra/core/base` → `MastraBase` (ligero: un logger de consola).
- `@mastra/core/logger` → `RegisteredLogger`, `ConsoleLogger`, `LogLevel` (ligero).
- `@mastra/core/observability` → `SpanType`, `InternalSpans`, `TracingEventType`, `EntityType`, `noOpLoggerContext`, `DEFAULT_BLOCKED_LABELS`, y `* as coreObservability` (para `claimSpanError`, `SB:266`). El módulo es relativamente ligero: tipos, no-ops, utilidades, `zod/v4` y `EntityType` (que viene de `@internal/core/storage`, solo esquemas Zod). Su `index.ts` también reexporta `rag-ingestion`, `context` y `loop/shared/execution-outcome`, que solo importan del propio módulo (`packages/core/src/observability/index.ts:9-32`).
- `@mastra/core/error` → `MastraError`, `ErrorDomain`, `ErrorCategory`. Importa `loop/shared/record-terminal-error-message` (`packages/core/src/error/index.ts:11`), que a su vez trae `agent/message-list` solo como tipo. Moderado.
- `@mastra/core/features` → `coreFeatures`, un `Set` de strings (`packages/core/src/features/index.ts`). Trivial.
- **`@mastra/core/utils`** → `getNestedValue`, `setNestedValue` (en `instances/base.ts`) y `fetchWithRetry` (exportadores). **Pesado en la fuente**: `packages/core/src/utils.ts` importa `./tools/tool`, `./tools/tool-builder/builder`, `@mastra/schema-compat/json-to-zod`, `zod/v4` y `node:crypto` (`utils.ts:1-21`). Con módulos ESM, esos imports se evalúan al cargar `utils`, salvo que el empaquetador haga tree-shaking (el paquete declara `"sideEffects": false`, `packages/core/package.json:947`). Cuánto queda realmente cargado depende del `dist`, que no se midió (inferido).
- **`@mastra/core/storage`** → `buildCreateSpanRecord`, `buildUpdateSpanRecord`, `buildLogRecord`, `buildMetricRecord`, `buildScoreRecord`, `buildFeedbackRecord` (`exporters/default.ts`, `exporters/mastra-storage.ts`). El índice de `storage` reexporta base, factory, retención, sistema de archivos, git, proveedores y dominios (`packages/core/src/storage/index.ts:1-17`). Es el import más pesado, pero llega por los exportadores de almacenamiento; el `index.ts` del paquete lo arrastra igualmente (`observability/mastra/src/index.ts:25`).

El `package.json` del paquete solo declara dos peerDependencies: `@mastra/core >=1.16.0-0 <2.0.0-0` y `zod` (`observability/mastra/package.json:52-55`); no hay otras dependencias de ejecución.

Conclusión (juicio de lectura): crear la instancia y un span no necesita construir ninguna clase de alto nivel de Mastra, pero **no se puede importar `@mastra/observability` sin cargar `@mastra/core`** (peer obligatorio, con `utils` y `storage` por la vía de los exportadores), así que no es una opción para nosotros. Sí es copiable el diseño: `BaseSpan`/`DefaultSpan` (~1.800 líneas con `serialization.ts`), `deepClean`, el bus y `BaseObservabilityInstance` solo dependen de `MastraBase` y de helpers pequeños.

### Dudas abiertas

- **Peso real del import:** no medí el `dist` ni ejecuté nada. No sé cuánto de `@mastra/core/utils` y `/storage` se evalúa al importar `@mastra/observability`, ni si el empaquetador lo elimina por tree-shaking.
- **`update()` tras `end()`:** vi que no se rechaza y que se emite `SPAN_UPDATED`. No sé si es intencional ni cómo lo trata cada exportador (el almacenamiento lo descarta como `span-not-updatable`, `CO:186-189`).
- **Herencia de `tracingPolicy`:** el comentario de `Span.tracingPolicy` dice "inherited from parent or explicitly set" (`TR:1481`), pero `BaseSpan` solo copia `options.tracingPolicy` (`SB:386`). No localicé dónde se hereda, si es que ocurre.
- **Tope global de tamaño:** no lo encontré en el camino de spans; los exportadores de almacenamiento tienen batchers por bytes (`exporters/platform-byte-batcher.ts`, `storage-byte-tracker.ts`) que no leí.
- **`model-tracing.ts` (1.601 líneas):** no lo leí; ahí se crean los spans `MODEL_STEP`/`MODEL_CHUNK` y se rellenan `usage`, `completionStartTime`, etc.
- **`recorded.ts` e hidratación desde almacenamiento:** solo leí la interfaz (`TR:1882-1957`), no la implementación.
- **Spans huérfanos con raíz excluida:** la deducción de 1.3 (`isRootSpan: false` sin `parentSpanId`, y tags perdidas) sale de leer el código; no hay un test que la confirme en lo que revisé.
- **Aliasing de objetos exportados:** que `exportSpan` entregue referencias (1.2) puede dejar a un exportador asíncrono viendo cambios posteriores del span. No lo comprobé con un caso real.


## 2. Instrumentación, contexto, muestreo y procesadores

Todas las rutas son relativas a la raíz del repositorio `mastra-ai/mastra`. El núcleo (`packages/core/src/observability/`) define tipos, `getOrCreateSpan` y los wrappers de contexto. La implementación concreta de spans, muestreo, procesadores y el `ModelSpanTracker` vive en `observability/mastra/src/`. El `core` solo habla con una interfaz (`ObservabilityInstance`, `Span`); no conoce exportadores.

### 2.1 Una generación de agente, de punta a punta

El punto de entrada es `Agent.generate()` (`packages/core/src/agent/agent.ts:10515`). Delega en `#prepareAndStartPlainWorkflow` (`agent.ts:10393`, método en `agent.ts:9297`), que crea el span raíz y ejecuta un workflow interno.

**Span raíz.** `agent.ts:9514` llama a `openAgentRunSpan` (`packages/core/src/agent/run-span.ts:31-61`), que a su vez llama a `getOrCreateSpan` (`run-span.ts:45`). Recibe:

- `name: \`agent run: '${entity.id}'\`` (`run-span.ts:48`).
- `input`: `options.messages` (o los datos de reanudación si es un resume) (`agent.ts:9511-9519`).
- `attributes`: `conversationId`, `instructions` (el system prompt como string), datos del modelo (`agent.ts:9520-9525`).
- `metadata`: `runId`, `resourceId`, `threadId` (`run-span.ts:58`, `agent.ts:9527-9531`).
- `tracingOptions` y `tracingContext` del llamador (`agent.ts:9534-9535`).

**Paso de contexto al workflow.** `agent.ts:9698` crea `createObservabilityContext({ currentSpan: agentSpan })` y lo pasa en `run.start({ ..., ...observabilityContext })` (`agent.ts:9701`). El workflow interno (`prepare-stream/index.ts:249`, política `InternalSpans.WORKFLOW`) crea sus propios `WORKFLOW_RUN` y `WORKFLOW_STEP` con `getOrCreateSpan` (`packages/core/src/workflows/workflow.ts:5168`, `handlers/step.ts:251`). Esos spans son internos y no se exportan salvo `includeInternalSpans: true`.

**Span de generación.** El paso `stream-text-step` llama `capabilities.llm.stream({... resolveObservabilityContext(...)})` (`packages/core/src/agent/workflows/prepare-stream/stream-step.ts:122-126`). En `MastraLLMVNext.stream`, `packages/core/src/llm/model/model.loop.ts:203` crea `MODEL_GENERATION` como hijo del span actual con `parentSpan?.createChildSpan(...)`, y en `model.loop.ts:244` crea el tracker: `modelSpan?.createTracker({ agentRunSpan })`.

**Steps, inferencia y chunks.** Los crea el tracker, no el núcleo directamente:

- `llm-execution-step.ts:1792` (`packages/core/src/loop/workflows/agentic-execution/`): `modelSpanTracker?.startStep()` abre `MODEL_STEP` (`observability/mastra/src/model-tracing.ts:711`).
- `llm-execution-step.ts:2425-2433`: `setInferenceContext` + `startInference` justo antes de invocar al modelo. Abre `MODEL_INFERENCE` (`model-tracing.ts:904`).
- `llm-execution-step.ts:2521`: `wrapInferenceStream` envuelve el stream crudo del proveedor (solo relojes y uso).
- `packages/core/src/loop/workflows/stream.ts:85`: `recordChunk(chunk)` se llama sobre cada chunk ya procesado (tras los output processors) y antes de encolarlo. De ahí salen los `MODEL_CHUNK`.

**Herramientas.** `tool-call-step.ts:1082` pasa `tracingContext: modelSpanTracker?.getTracingContext()`, que devuelve el step actual (`model-tracing.ts:545-549`). `tools/tool-builder/builder.ts:1042` crea `TOOL_CALL` con `getOrCreateSpan` (`name: \`tool: '${name}'\``, `input: args`). Queda como hijo de `MODEL_STEP`, hermano de `MODEL_INFERENCE`; la cabecera de `model-tracing.ts:11-12` lo dice explícitamente.

**Cierre.** El `MODEL_GENERATION` se cierra en `onFinish` con `endGeneration` (`model.loop.ts:387`) antes del `onFinish` del usuario, para que termine antes que el agente (comentario en `model.loop.ts:383-384`). El `AGENT_RUN` se cierra en `#executeOnFinish` con `agentSpan?.end({ output: { text, object, files } })` (`agent.ts:10020`).

Árbol resultante (agente con una herramienta, dos steps):

```
AGENT_RUN        agent run: 'id'          input=messages, attributes.instructions
 [WORKFLOW_RUN / WORKFLOW_STEP internos: prepare-tools, prepare-memory, stream-text-step]
 └─ MODEL_GENERATION  llm: 'modelId'      input={messages:[system..., ...]}, usage total
     ├─ MODEL_STEP  step: 0               input=[{role,content}] resumido
     │   ├─ PROCESSOR_RUN ...             (hermano de inference; solo si hay processors)
     │   ├─ MODEL_INFERENCE inference: 0  solo tiempo del proveedor, usage, TTFT
     │   ├─ MODEL_CHUNK  chunk: 'text'    output={text acumulado}
     │   ├─ MODEL_CHUNK  chunk: 'tool-call'  output={toolName,toolCallId,toolInput}
     │   └─ TOOL_CALL    tool: 'nombre'   input=args, output=resultado
     └─ MODEL_STEP  step: 1
         ├─ MODEL_INFERENCE inference: 1
         └─ MODEL_CHUNK chunk: 'text'
```

Las líneas `[WORKFLOW_...]` y `PROCESSOR_RUN` son las únicas que no vi crear paso a paso en esta ruta: los workflows internos sí (citas arriba); la ubicación de `PROCESSOR_RUN` bajo el step la tomo del comentario de `llm-execution-step.ts:2549` ("Stream processors run per step, so their spans belong under the step span") (inferido para el resto).

El árbol exportado oculta los spans internos: `getParentSpan` salta ancestros internos o excluidos (`observability/mastra/src/spans/base.ts:597-611`).

### 2.2 Cómo se registra una llamada LLM

**Entrada (`MODEL_GENERATION`).** `model.loop.ts:206-208`:

```ts
input: {
  messages: [...messageList.getAllSystemMessages(), ...messages],
},
```

Son los mensajes normalizados del formato AI SDK v5 (`messageList.get.all.aiV5.model()`, `model.loop.ts:180`), con los de sistema primero. No es el cuerpo HTTP renderizado: el prompt de cada step se resume aparte (abajo). La ruta legacy (`packages/core/src/llm/model/model.ts:191-194`) guarda además `schema` en el input; la ruta del loop no lo hace (`responseFormat: 'json_schema'` aparece solo en el contexto de inferencia, `llm-execution-step.ts:2431`; el schema en sí no lo vi registrado, inferido).

**Atributos (`model.loop.ts:209-217`):** `model`, `provider`, `streaming: true`, `parameters: modelSettings`, `tools` (definiciones serializadas, JSON schema incluido, calculadas una vez en `model.loop.ts:194-202`) y `resultType`. El tipo está en `packages/core/src/observability/types/tracing.ts:323-366`. Nota: `streaming: true` está fijo; `generate()` también pasa por el loop de streaming.

**Salida (`model.loop.ts:387-441`):** `text`, `object`, `reasoning`, `reasoningText`, `files`, `sources`, `warnings`, y `toolCalls` aplanados a `{toolCallId, toolName, args}`. Atributos finales: `finishReason`, `usageIncomplete`, `responseId`, `responseModel` (el modelo real que respondió, que puede diferir del pedido) y `usage`.

**Tokens.** `extractUsageMetrics` (`observability/mastra/src/usage.ts:173`) convierte el uso del SDK a `UsageStats`: `inputTokens`, `outputTokens`, `inputDetails` (`cacheRead`, `cacheWrite`, `cacheWrite5m/1h`) y `outputDetails.reasoning`. Tiene ramas por proveedor (Anthropic suma los tokens de caché al input si el SDK no los incluyó, `usage.ts:237-261`). Si no hay uso devuelve `{}`. El coste lo calcula aparte `costContext`, a partir de metadatos del proveedor (OpenRouter, Vercel Gateway: `model-tracing.ts:76-165`).

**Steps e inferencias.** `MODEL_STEP` e `INFERENCE` guardan un preview superficial del prompt: `normalizeMessages` (`model-tracing.ts:310`) reduce cada mensaje a `{ role, content: string }` y las partes no textuales a marcadores (`[image]`, `[file]`, `[tool: nombre]`, `summarizePart`, `model-tracing.ts:177`). `MODEL_INFERENCE` añade en atributos lo que de verdad se envió a esa llamada (`ModelInferenceContext`, `tracing.ts:1756-1763`): `parameters`, `providerOptions`, `availableTools`, `tools`, `toolChoice`, `responseFormat`; esto refleja las mutaciones de processors y `prepareStep` (`llm-execution-step.ts:2407-2431`).

**Tiempo hasta el primer token (TTFT).** `#captureCompletionStartTime` (`model-tracing.ts:506-529`) se dispara con el primer chunk de tipo respuesta del proveedor (`MODEL_RESPONSE_CHUNK_TYPES`, `model-tracing.ts:404-417`: `response-metadata`, `text-delta`, `tool-call-delta`, etc.). Calcula `now - inference.startTime`, lo guarda como `completionStartTime` y `timeToFirstTokenMs`, y lo copia con "el primero gana" a step, generación y `AGENT_RUN` (`model-tracing.ts:521-528`). El export lo expone en el nivel superior (`observability/mastra/src/spans/base.ts:801`, `834`). Los chunks "propios" de Mastra (marcadores de ciclo de vida, partes `data-*`) no cuentan.

### 2.3 `ModelSpanTracker`: qué almacena y cuándo emite

Clase en `model-tracing.ts:425`. Una instancia por `MODEL_GENERATION`, compartida entre todos los steps.

**Estado.** Span de step, de inferencia y de chunk actuales; `#accumulator` (texto, razonamiento o argumentos de herramienta del chunk en curso); `#inferenceContent` (texto y tool calls ya procesados de la inferencia abierta); `#inferenceParts` (razonamiento, resultados de herramientas del proveedor); relojes de primer chunk; `#pendingInferenceFinish` (fin del proveedor retenido); contadores `#stepIndex` y `#chunkSequence` (`model-tracing.ts:426-483`).

**Dos flujos separados.**

1. *Flujo del proveedor* (`wrapInferenceStream` → `wrapStream(stream, true)`, `model-tracing.ts:1352-1394`). Solo toma relojes, `responseId`, el modelo servido y el `finish`. Cuando llega `finish`, no cierra la inferencia: guarda tiempo de fin, payload y atributos en `#pendingInferenceFinish` (`model-tracing.ts:754-763`).
2. *Flujo procesado* (`recordChunk`, `model-tracing.ts:1430`). Va tras los output processors, así que el contenido ya está redactado o rechazado. Al llegar `step-finish` cierra la inferencia con la hora de fin del proveedor y el contenido procesado (`#closeInference`, `model-tracing.ts:800-865`), y luego el step (`#endStepSpan`, `model-tracing.ts:1006`).

Razón de la separación (comentario `model-tracing.ts:431-436`): la duración de `MODEL_INFERENCE` no debe incluir trabajo de processors ni de herramientas.

**Agregación de chunks.** `text-start/delta/end` abre un `MODEL_CHUNK` con duración y concatena en `#accumulator.text`; un `text-delta` sin `text-start` abre el span igualmente (`model-tracing.ts:1212-1236`). Un cambio de tipo de chunk cierra el anterior (`#startChunkSpan`, `model-tracing.ts:1114-1118`). Los tool calls usan `tool-call-input-streaming-start` + `tool-call-delta` y se cierran en `tool-call`, parseando el JSON acumulado (`model-tracing.ts:1264-1298`). `tool-result` es un span de evento (duración cero, `createEventSpan`, `model-tracing.ts:1164-1196`). Los chunks `raw`, `start`, `response-metadata`, `source`, `file`, `error`, `abort`, `tool-error` no generan spans (`model-tracing.ts:1529-1545`). Un span por segmento semántico, no por delta.

**Cierre ante problemas.** Un `finish` sin `step-finish` (porque un processor lo descartó) liquida la inferencia con los datos del proveedor (`#settlePendingInference`). Una suspensión (`tool-call-suspended`/`approval`) cierra step e inferencia con el uso que trae el chunk (`#endSuspendedStep`, `model-tracing.ts:1069`).

### 2.4 Propagación de contexto

**El mecanismo principal es el argumento explícito.** `TracingContext` es `{ currentSpan?: AnySpan }` (`tracing.ts:2308`). `createObservabilityContext(tracingContext)` (`packages/core/src/observability/context-factory.ts:43`) arma el paquete `{ tracing, loggerVNext, metrics, tracingContext }`; el logger y las métricas se derivan del span actual (`context-factory.ts:14-30`). Si no hay span usa constantes no-op (`observability/no-op.ts`, `noOpTracingContext = { currentSpan: undefined }`). Cada API interna recibe `tracingContext` y pide un hijo con `?.createChildSpan`, de modo que sin observabilidad configurada no se ejecuta nada.

`getOrCreateSpan` es el único punto de decisión "hijo o raíz" (`packages/core/src/observability/utils.ts:198-274`):

```ts
if (tracingContext?.currentSpan) {
  return tracingContext.currentSpan.createChildSpan({ type, attributes, ...rest, metadata, requestContext, ... });
}
const instance = options.mastra?.observability?.getSelectedInstance({ requestContext });
return instance?.startSpan<T>({ type, attributes, ...rest, metadata, requestContext,
  tracingOptions: rootTracingOptions, traceId: rootTracingOptions?.traceId, ... });
```

Si hay span actual, crea un hijo; si no, pide a la instancia seleccionada (según `configSelector`, `registry.ts:61-72`) que cree una raíz. Sin `mastra` configurado devuelve `undefined`.

**`AsyncLocalStorage` es secundario.** `context-storage.ts:12` declara `spanContextStorage`. `executeWithContext(Sync)` (`context-storage.ts:67-100`) ejecuta una función con el span en el store y, si hay un bridge OTel, delega en `span.executeInContext` para que HTTP o DB auto-instrumentados cuelguen del span correcto. Se usa en 63 sitios del núcleo, p. ej. alrededor de la llamada al modelo (`llm-execution-step.ts:2443`). Su lectura (`resolveCurrentSpan`) la consumen solo el logger (`logger/dual-logger.ts:130`), `message-list.ts:511`, el clasificador y el resolver de skills (`agent.ts:2412`). La inicialización es explícita (`initContextStorage()` en el constructor de `Mastra`, `mastra/index.ts:1922`) porque el paquete declara `sideEffects: false` y el módulo con `node:async_hooks` debe seguir fuera de bundles de navegador (`context-storage.ts:30-39`; `utils.ts:1-7`).

**Por qué existe `wrapMastra`.** Un step de workflow o una herramienta recibe el objeto `mastra` y puede hacer `mastra.getAgent('x').generate(...)`. Ese agente hijo no sabe de qué span cuelga. `wrapMastra(mastra, tracingContext)` (`context.ts:54-103`) devuelve un `Proxy` que intercepta `getAgent`/`getAgentById` y `getWorkflow`/`getWorkflowById` y envuelve el resultado: `wrapAgent` inyecta `createObservabilityContext(tracingContext)` en `generate/stream/generateLegacy/streamLegacy` (`context.ts:17`, `125-158`); `wrapWorkflow` hace lo mismo con `execute` y `createRun` (`wrapRun` intercepta `start`, `context.ts:164-246`). Evita que el autor de la herramienta pase el contexto a mano. Se aplica en `tools/tool-builder/builder.ts:762` y `workflows/handlers/step.ts:463`.

Detalles: no envuelve si el span es `NoOpSpan` (`context.ts:34-37`, `59`); cada fallo del proxy cae al objeto original con `console.warn` (`context.ts:90-93`, `99-102`); un `WeakMap` (`tracingProxyTargets`, `context.ts:29`) permite deshacer el proxy con `unwrapMastraTracingProxy` porque la identidad del objeto importa en registros indexados por instancia de Mastra (`agent/durable/run-registry.ts:62`). Hay un detalle menor: `WORKFLOW_METHODS_TO_WRAP` lista `'createRun'` dos veces (`context.ts:20`), probablemente un resto de renombrado.

**Trace id o span padre externo.** Se pasa en `tracingOptions` (`traceId`, `parentSpanId`). `getOrCreateSpan` los reenvía a `startSpan`: `traceId` fija el id de traza (`utils.ts:261`) y `parentSpanId` se guarda como `externalParentSpanId` (`utils.ts:268`), no como padre dentro de Mastra (comentario `utils.ts:266-267`; `tracing.ts:2257-2263`). Validación: traza 1-32 hex, span 1-16 hex (`spans/default.ts:99-125`, `326-336`); un id inválido genera uno nuevo o se ignora, con `console.error`. `nestUnderRun(run)` (`utils.ts:282`) y `nestUnderParent: true` anidan una ejecución bajo una anterior de Mastra.

**W3C `traceparent` no es la vía del agente.** `parseTraceparent`/`formatTraceparent` existen en `packages/core/src/observability/w3c.ts:21-33` (regex estricta, rechaza versión `ff` e ids a cero). Solo los usan el borde MCP (`packages/mcp/src/shared/trace-context.ts`, `server/request.ts:47-56`, que lo registra como `SpanLink`) y el proxy de herramientas de cliente (`observability/mastra/src/client/`). Para llamar a un agente se pasan `traceId` y `parentSpanId` ya extraídos; la doc lo confirma (`docs/src/content/en/docs/observability/tracing/overview.mdx:852-870`).

### 2.5 Opciones de tracing por llamada

`TracingOptions` (`tracing.ts:2237-2289`): `rootSpanName`, `metadata`, `requestContextKeys`, `traceId`, `parentSpanId`, `nestUnderParent`, `tags`, `hideInput`, `hideOutput`. Cómo llegan a los spans:

- **Metadata.** `getOrCreateSpan` mezcla `rest.metadata` con `tracingOptions.metadata`; este último gana, pero una clave con valor `undefined` no borra la del span (`utils.ts:211-216`). `startSpan` lo vuelve a mezclar solo para raíces (`instances/base.ts:271-272`) y, si hay `requestContext` y claves, extrae valores con notación de puntos (`extractMetadataFromRequestContext`, `base.ts:785-805`, `extractKeys`). Las claves vienen de la config de la instancia más las de la llamada, sin duplicados (`computeTraceState`, `base.ts:754-780`). Los hijos heredan metadata del padre en el constructor (`spans/base.ts:372-375`).
- **Tags.** Solo para la raíz (`instances/base.ts:289`; `spans/base.ts:394`); se exportan solo en la raíz y si no es `nestUnderParent` (`spans/base.ts:838`).
- **`hideInput`/`hideOutput`.** Se guardan en `TraceState` calculado una vez por traza (`base.ts:754-780`); los hijos lo heredan de `parent.traceState` (`instances/base.ts:263`). Se aplican solo al exportar: `exportSpan` pone `input`/`output` a `undefined` (`spans/base.ts:793-794`, `815-816`). También recortan `errorInfo` con `redactErrorInfo` (`spans/base.ts:818`). No tocan `attributes` ni `metadata`, de modo que `attributes.instructions` del `AGENT_RUN` y `parameters` siguen saliendo (verificado en el código; no probé un exportador real). Además los processors ven el input original: el ocultado ocurre después (`getSpanForExport` hace `processSpan` y luego `exportSpan`, `base.ts:872-880`).
- **`rootSpanName`.** Solo raíz (`instances/base.ts:293`).
- **Entidad.** Cada span hereda `entityType/Id/Name` del padre no interno más cercano si no los declara (`spans/base.ts:397-403`).

### 2.6 Muestreo

**Estrategias** (`observability/mastra/src/config.ts:11-16`, tipos en `core.ts:434-446`): `always` (predeterminada, `base.ts:141`), `never`, `ratio` con `probability` entre 0 y 1, y `custom` con `sampler(options?: { requestContext, metadata })`.

**Dónde se decide.** Solo en la raíz, dentro de `startSpan` (`base.ts:241-256`):

```ts
if (options.parent) {
  if (!options.parent.isValid) return new NoOpSpan<TType>({ ...rest, metadata }, this);
} else if (!(options.samplingDecision ?? this.shouldSample(customSamplerOptions))) {
  return new NoOpSpan<TType>({ ...rest, metadata }, this);
}
```

`shouldSample` (`base.ts:725-749`) hace un `switch` sobre la estrategia; un `ratio` con probabilidad fuera de rango registra un aviso y devuelve `false`; `ratio` usa `Math.random() < probability`. `customSamplerOptions` lo arma `getOrCreateSpan` con `requestContext` y la metadata ya mezclada (`utils.ts:269-272`), así que un sampler puede decidir por `metadata.userTier`, p. ej.

**Herencia.** Un hijo mira `parent.isValid`: `NoOpSpan.isValid` es siempre `false` (`spans/no-op.ts:31-33`), así que el hijo de un span no muestreado es otro `NoOpSpan`. Todo o nada por traza (comentario `base.ts:232-239`, issue #11504). Una reanudación puede forzar la decisión con `samplingDecision` (`utils.ts:270`, `agent.ts:15933`).

**Coste de una traza no muestreada.** No es cero. La raíz devuelve un `NoOpSpan` real, no `undefined` (solo es `undefined` si no hay instancia). `end/error/update` son no-ops (`no-op.ts:25-29`), no se emiten eventos, y `alwaysExcluded` evita `deepClean` de `input`/`attributes` (`spans/base.ts:360-366`, `421-431`). Pero el constructor sigue ejecutándose en cada hijo y cada chunk: llama `observabilityInstance.getConfig()` (copia el objeto de configuración, `base.ts:460`), hace `deepClean` de `metadata` (`spans/base.ts:372-375`) y calcula la herencia de entidad. Además el loop sigue creando el tracker sobre el `NoOpSpan` y `recordChunk` crea un `NoOpSpan` por chunk. `model.loop.ts:194` calcula las definiciones de herramientas si hay `parentSpan`, y un `NoOpSpan` es truthy (inferido: no vi que el filtro `isValid` de `llm-execution-step.ts:2416` se aplique también aquí). Coste proporcional al número de chunks, sin I/O.

Un span "excluido" por `excludeSpanTypes` o interno también omite `deepClean`, pero sigue emitiendo métricas (`base.ts:935-945`).

### 2.7 Procesadores de salida y `SensitiveDataFilter`

**Interfaz** (`tracing.ts:2347-2361`): `name`, `process(span?: AnySpan): AnySpan | undefined`, `shutdown(): Promise<void>`. Contrato: mutar el span recibido y devolver **la misma instancia**, o `undefined` para descartarlo. Devolver una copia se rechaza: `processSpan` compara `processed !== span`, registra error y descarta el span, porque `exportSpan`/`isValid` son miembros de la instancia viva (`base.ts:839-870`).

**Orden y errores.** Se ejecutan en el orden del array `spanOutputProcessors`. Cada uno va en `try/catch`; si lanza, se registra y se continúa con el siguiente con el span tal como estaba (`instances/base.ts:859`). Si uno devuelve `undefined`, el bucle corta y el span no se exporta (`base.ts:841-843`).

**Cuándo corren.** En cada emisión, no una vez: `emitSpanStarted` y `emitSpanUpdated` pasan por `getSpanForExport` (`base.ts:872-880`, `922-929`, `998-1005`) y `emitSpanEnded` ejecuta `processSpan` explícitamente (`base.ts:935-947`). Los procesadores mutan el span vivo. Por eso `SensitiveDataFilter` es idempotente (recuerda los tokens que emitió). La doc dice "Processors run once" (`overview.mdx:494`), lo cual no coincide.

**Auto-aplicación.** `Observability` añade un `SensitiveDataFilter` por defecto al **final** de la lista de cada config que no lo incluya, para redactar también lo que añadan procesadores del usuario (`observability/mastra/src/default.ts:134-190`). Se desactiva con `sensitiveDataFilter: false` y no se aplica a instancias ya construidas (solo avisa, `default.ts:171-181`).

**`SensitiveDataFilter`** (`observability/mastra/src/span_processors/sensitive-data-filter.ts`):

- *Qué procesa* (`process`, líneas 125-135): `attributes`, `metadata`, `input`, `output`, `errorInfo`, `stopReasonContext`, `requestContext`. Muta el span.
- *Coincidencia por clave, igualdad exacta tras normalizar* (`normalizeKey` = minúsculas y quitar todo lo no alfanumérico, líneas 246-264). Por defecto: `password, token, secret, apikey, secretkey, accesskey, auth, authorization, bearer, bearertoken, jwt, credential, clientsecret, privatekey, refresh, ssn` (líneas 92-111). Consecuencia verificada por su test (`senstive-data-filter.test.ts:271-297`): `authToken` o `accessToken` **no** se redactan; `api-key`, `Api Key` sí. `key` a secas tampoco.
- *No mira valores en texto libre.* Una contraseña dentro de un `content` de mensaje no se detecta. La única inspección de valores: si un string parece JSON (`isJsonCandidate`, líneas 208-232), se parsea, se filtra y se reserializa (`redactJsonString`, 270-287).
- *Recursión* (`deepFilter`, 163-206): recorre objetos y arrays, `WeakSet` contra ciclos (devuelve `'[Circular Reference]'`), conserva `Date`. Si una clave es sensible y su valor es objeto o array, lo reemplaza entero por el token; si es escalar, aplica el estilo.
- *Estilos* (`redactValue`, 299-331): `full` (por defecto, `[REDACTED]`); `partial` (3 caracteres a cada lado, `…` en medio; si longitud ≤ 6 usa el token completo); `indexed` (`[APIKEY_1]`: etiqueta = clave normalizada en mayúsculas, contador por etiqueta, mismo valor → mismo token dentro de la traza, clave del mapa = SHA-256 del valor para no retener secretos).
- *Límites del estado `indexed`:* 1000 trazas en LRU (`MAX_TRACKED_TRACES`, línea 23, `getTraceState` 142-156) y 1000 valores por traza (línea 30); más allá de eso cae al token completo.
- *Fallo:* si filtrar un campo lanza, ese campo pasa a `{ error: { processor: 'sensitive-data-filter' } }` (`tryFilter`, 234-240).

**Otros procesadores integrados.** Ninguno: `span_processors/index.ts` solo exporta este. Lo parecido vive en otro nivel: `excludeSpanTypes`, `spanFilter` (se aplica a `ExportedSpan` ya procesado, `base.ts:881-891`) y `serializationOptions` (límites de `deepClean`). `deepClean` limita por defecto profundidad 8, strings de 128 KB, 50 elementos por array y 50 claves por objeto (`spans/serialization.ts:41-46`, `mergeSerializationOptions`), de modo que un array de más de 50 mensajes queda truncado en el span (inferido de la constante; no vi la rama que recorta).

### 2.8 Errores, abortos y robustez

**Cuando la llamada lanza.** El patrón general es `try { ... span.end({output}) } catch (e) { span.error({ error, ...executionFailureTermination(e) }); throw e }`. Ejemplos: herramienta en `tool-builder/builder.ts:1004-1027`; ruta legacy del LLM en `model.ts:291-335`; agente en `agent.ts:9745` (`agentSpan?.error({ ..., endTree: true })`). `Span.error` (`spans/default.ts:169-229`): guarda `errorInfo` (mensaje, nombre, stack; para `MastraError` usa la pila de la causa original; añade `statusCode`, `url` sin query y `responseBody` de un `APICallError`), aplica `outcome` y cierra el span (o solo lo actualiza con `endSpan: false`).

**Resultados clasificados.** Cada cierre lleva `outcome` (`success | error | abort | interrupted | suspend | limit | blocked | unknown`) y un `stopReason` cerrado (`max_steps`, `timeout`, `context_window_exceeded`, `content_filter`, `authentication`, etc.), definidos en `packages/core/src/observability/types/outcome.ts:2-47`. `executionFailureTermination` (`execution-outcome.ts`) los infiere de la cadena de `cause`: 401/403 → `blocked`, `MastraTimeoutError` → `limit/timeout`, fallo de modelo vs. de runtime. Está envuelto en `try/catch` porque corre en rutas de fallo y no puede sustituir al error original. Un span que termina sin outcome pasa a `'unknown'` (`spans/default.ts:140`).

**Abortos.** `interruptedByRun` convierte `abort` y `timeout` total en `interrupted` para los spans descendientes (`model-tracing.ts:62-71`). `endGeneration` con `abort` o `timeout` cierra el chunk, la inferencia y el step abiertos (`model-tracing.ts:627-639`). `end({ endTree: true })` cierra recursivamente los hijos abiertos antes que el padre (`spans/default.ts:134-138`, `spans/base.ts:505-528`), marcándolos `interrupted` si el padre fue abort/interrupted/timeout. `end()` es idempotente (`if (this.endTime) return`, `spans/default.ts:131`) y un span que cierra con hijos abiertos los reasigna al ancestro vivo más cercano (`detachFromParent`, `spans/base.ts:540-559`).

**Que la observabilidad no rompa la app.** Capas:

1. `recordChunk` entero va en `try/catch` vacío con el comentario "Optional telemetry must not affect stream delivery" (`model-tracing.ts:1430`, `catch` al final de la función); el llamador en `loop/workflows/stream.ts:84-89` añade otro `try/catch`.
2. Cada procesador, `spanFilter`, la extracción de métricas y la liberación del bridge están en su propio `try/catch` (`base.ts:858`, `884-891`, `947-960`, `987-990`).
3. El bus enruta a cada exportador con `try/catch` síncrono y `.catch` asíncrono: un exportador roto no afecta a otros (`bus/route-event.ts:52-65`, `160-171`). `emit` es síncrono y las promesas se rastrean solo para `flush()` (`observability-bus.ts:164-181`, `208-215`).
4. Los wrappers de proxy caen al objeto original (§2.4). `console.error` ante ids inválidos en vez de lanzar.
5. Límites duros en la serialización (`deepClean`) antes de retener datos en memoria.

No hay una barrera general. Lo que no vi protegido: `shouldSample` con un `sampler` personalizado que lance (`base.ts:252`, `745`) y `exportSpan` en `getProcessedSpanForExport` (`base.ts:896-910`) están fuera de `try/catch` (inferido: una excepción ahí llegaría al llamador de `startSpan` o `span.end`).

### 2.9 Qué es reutilizable para una sola llamada con salida estructurada

La forma más simple que ofrece Mastra está en la ruta legacy `model.ts:189-335`, y es la que conviene copiar: **un span de generación alrededor de una llamada**.

```ts
const llmSpan = currentSpan?.createChildSpan({
  type: MODEL_GENERATION, name: `llm: '${model.modelId}'`,
  input: { messages, schema },
  attributes: { model, provider, parameters: {...}, streaming: false },
  metadata: { runId, threadId, resourceId } });
try {
  const result = await executeWithContext({ span: llmSpan, fn: () => generateText(args) });
  llmSpan?.end({ output: { text, object, toolCalls, warnings },
                 attributes: { finishReason, responseId, responseModel, usage } });
} catch (e) { llmSpan?.error({ error }); throw e; }
```

Se reutiliza sin agentes ni workflows:

1. **El modelo de datos.** Un span `MODEL_GENERATION` con `input = {messages (system primero), schema}`, `attributes = {model, provider, parameters, finishReason, usage, responseModel}` y `output = {text, object, warnings}`. Para sugerencias, un único span por petición basta: añadir `metadata` con ids propios (texto, versión del prompt) y guardar `output.object` con las sugerencias.
2. **`usage` normalizado.** `UsageStats` con `inputTokens`, `outputTokens`, `cacheRead/cacheWrite` y `reasoning` (`usage.ts:173`); la lógica por proveedor es lo costoso de reescribir.
3. **`outcome` y `stopReason` cerrados** con un clasificador de errores (`execution-outcome.ts`). Útil para distinguir fallo del proveedor, límite de contexto y filtro de contenido en una evaluación posterior.
4. **Límites de serialización** (`deepClean`: profundidad, longitud de string, tamaño de array) antes de persistir.
5. **Redacción por clave** como un procesador que muta el span antes de exportar, con orden fijo y `try/catch` por procesador. Solo cubre claves; los prompts con texto sensible requieren otra regla (`hideInput`).
6. **`hideInput/hideOutput` aplicados al exportar**, no al capturar: el dato sigue disponible en memoria.
7. **Cierre idempotente y telemetría que no lanza.** `end()` ignora un segundo cierre; las rutas de fallo no deben sustituir al error original.
8. **Muestreo en la raíz** con herencia vía `isValid`. Para una sola llamada es innecesario (siempre `always`).

No se reutiliza: el árbol agente/workflow/step, `wrapMastra`, `TraceState` con `requestContextKeys` ni el `ModelSpanTracker` con sus dos flujos (solo hace falta si se usa streaming con herramientas). Con una llamada no streaming, el tracker no se necesita (inferido).

Dos huecos para nuestro caso, no cubiertos por Mastra: el **resultado humano** (aceptada/rechazada) no es un campo del span, sino un evento separado de *feedback/score* que referencia `traceId`/`spanId` (los tipos `FeedbackInput`, `ScoreInput` están en `packages/core/src/observability/types/`; su diseño pertenece a otra parte del informe), y el **prompt renderizado** no se guarda: solo los mensajes normalizados y un resumen por step. Si queremos reproducir la llamada hay que guardar la plantilla y sus variables en `metadata`.

### 2.10 Contradicciones entre docs y código

- *Procesadores "se ejecutan una vez"* (`overview.mdx:494`). En código corren en cada `SPAN_STARTED`, `SPAN_UPDATED` y `SPAN_ENDED` (§2.7). Se confía en el código.
- *"Las inferencias ya no capturan la salida de la respuesta"* (`overview.mdx:68`). En el código `#closeInference` sí escribe `output` con el contenido procesado (`model-tracing.ts:770-777`, `800-865`), y el comentario de `startInference` y el tipo `ModelStepResult` (`tracing.ts:1215-1220`, "on `MODEL_INFERENCE` spans") lo asumen. Tomo el código; la doc parece desfasada (inferido).
- *`traceparent` W3C*: la doc de tracing lo presenta como parte de la integración externa, pero para agentes y workflows solo se pasan `traceId` y `parentSpanId`; `traceparent` se parsea únicamente en MCP y herramientas de cliente (§2.4).
- *Nombres de campos de sensibles:* la doc enumera nombres tipo `token` y puede sugerir que `accessToken` se cubre; el código exige igualdad exacta tras normalizar (§2.7).

### Dudas abiertas

- No leí `Workflow.execute`/`executionEngine` para confirmar quién cierra el `WORKFLOW_RUN` interno ni los `WORKFLOW_STEP` de `prepare-stream` bajo el `AGENT_RUN`; el árbol los muestra como internos por la política, no por haber seguido su ciclo de vida completo.
- No localicé dónde se crean los `PROCESSOR_RUN` de procesadores de input/output de un step; su posición bajo `MODEL_STEP` está inferida de comentarios.
- No leí el cuerpo completo de `deepClean` (límites de array y claves): las constantes están, la rama que trunca no.
- No verifiqué qué hace `agent.generate()` para devolver `traceId`/`spanId` en el resultado (la doc lo afirma, `overview.mdx:794-810`).
- No analicé los exportadores (parte de otro apartado): el comportamiento real de `onTracingEvent` con spans `SPAN_UPDATED` repetidos y el coste de los procesadores corriendo en cada emisión.
- Un `sampler` personalizado que lance una excepción y un `exportSpan` que falle parecen no estar capturados; no encontré test que lo confirme o lo desmienta.
- La ruta durable (`packages/core/src/agent/durable/`, `segment-spans.ts`, `rebuildSpan`) añade reconstrucción de spans entre procesos; no la estudié y no afecta al caso de una sola llamada.


## 3. Exportación, almacenamiento y consulta

Todas las rutas son relativas a la raíz del repositorio Mastra. Lo que no pude leer o ejecutar se marca "(inferido)". No ejecuté nada del clon.

### 3.1 Contrato del exportador y eventos

`ObservabilityExporter` (`packages/core/src/observability/types/core.ts:629-667`) extiende `ObservabilityEvents` (`core.ts:597-624`). Sus miembros:

| Miembro | Obligatorio | Función |
|---|---|---|
| `name` | sí | Identificador |
| `init?(options)` | no | Se llama con acceso a `Mastra` y a `emitDropEvent` |
| `__setLogger?` | no | Inyecta el logger de Mastra |
| `onTracingEvent`, `onLogEvent`, `onMetricEvent`, `onScoreEvent`, `onFeedbackEvent` | no | La presencia del handler equivale a soportar la señal (comentario en `observability/mastra/src/exporters/base.ts:194`) |
| `onFeedbackReplacementEvent`, `onFeedbackReviewStatusEvent` | no | Reemplazo completo y cambio de `reviewStatus`; los exportadores que no los implementan los ignoran |
| `onDroppedEvent` | no | Notificación de descartes del pipeline |
| `exportTracingEvent` | sí | Entrada de trazas |
| `addScoreToTrace?`, `flush()`, `shutdown()` | `flush`/`shutdown` sí | `flush` no libera recursos; `shutdown` sí |

Tipos de evento (`core.ts:171-178`): `TracingEvent | LogEvent | MetricEvent | ScoreEvent | FeedbackEvent | FeedbackReplacementEvent | FeedbackReviewStatusEvent`. Las trazas son tres eventos (`TracingEventType`: `span_started`, `span_updated`, `span_ended`, `packages/core/src/observability/types/tracing.ts:2330-2342`). Un score es `{type:'score', score: ExportedScore}` (`types/scores.ts:~60-131`). Un feedback es `{type:'feedback', feedback: ExportedFeedback}` con `feedbackId`, `feedbackType`, `value: number|string`, `comment`, `sourceId`, `reviewStatus` (`types/feedback.ts:56-158`). Un descarte es `ObservabilityDropEvent` con `reason: 'unsupported-storage' | 'retry-exhausted' | 'span-not-updatable'` (`core.ts:187-207`).

`BaseExporter` (`exporters/base.ts:84-260`) se encarga de:

- **Logger.** Crea un `ConsoleLogger` con nivel configurable; `__setLogger` lo reemplaza (`:105-120`).
- **Desactivación.** `setDisabled(reason)` marca el estado privado y loguea (`:151`). `exportTracingEvent` retorna sin hacer nada si está desactivado (`:207-213`).
- **Formateo.** `applySpanFormatter` aplica `customSpanFormatter` y, si falla, sigue con el evento original (`:166-184`).
- **Enrutado.** `onTracingEvent` delega en `exportTracingEvent`, que llama al abstracto `_exportTracingEvent` (`:196-220`).
- **Ciclo de vida.** `flush()` es un no-op con log y `shutdown()` solo loguea (`:248-259`).

Otros exportadores en `exporters/index.ts:1-18`: `ConsoleExporter` (imprime con logger), `DefaultExporter` (deprecado, copia casi literal del storage exporter, `default.ts:34-96`), `CloudExporter`, `MastraPlatformExporter`, `TestExporter` (colección en memoria de las cinco señales y salida a archivo, `test.ts:1-12`). No hay exportador JSON/NDJSON propio de producción. Por defecto `default.ts:163` instala `[new MastraStorageExporter(), new MastraPlatformExporter()]`.

### 3.2 `MastraStorageExporter`

Fuente: `observability/mastra/src/exporters/mastra-storage.ts` y `event-buffer.ts`.

**Configuración y defaults** (`mastra-storage.ts:50-60,141-149`): `maxBatchSize` 1000, `maxBufferSize` 10000, `maxBatchWaitMs` 5000, `maxRetries` 4, `retryDelayMs` 500, `strategy: 'auto'`. Modo opcional `byteBatching` (`storage-byte-tracker.ts:4-19`): umbral de 8 MiB y 1 escritura concurrente por defecto. Se ignora con `realtime` (`:219-225`).

**Estructura del buffer** (`event-buffer.ts:33-48`): `#creates`, `#updates`, `#heldRetries` (cierres de span que el store no aplicó, con hora de reintento; no cuentan en `totalSize`), `#allCreatedSpans`, `#pendingCreateSpans`, `#endedSpans` (tope `MAX_ENDED_SPANS = 10_000`, línea 15) y `#preInit`. Cada evento lleva `retryCount`.

**Estrategias** (`types.ts:6,9`: `'realtime' | 'batch-with-updates' | 'insert-only' | 'event-sourced'`). El enrutado de `EventBuffer.addEvent` (`event-buffer.ts:92-146`) produce:

| Evento | `realtime` / `batch-with-updates` | `insert-only` | `event-sourced` |
|---|---|---|---|
| `span_started` | create (y marca "pendiente de create") | se ignora | create |
| `span_updated` | update | se ignora | se ignora |
| `span_ended` (span normal) | update (cierre) | create con el span completo | create |
| `span_ended` (span evento, `isEvent`) | create | create | create |
| metric, log, score, feedback | create | create | create |

`realtime` hace flush en cada evento y espera la escritura (`shouldFlush`, `:263-265`). Si hay agentes o workflows durables, cae a `batch-with-updates` con un warning (`:782-788`). La estrategia se resuelve con `observabilityStrategy.preferred/supported` del store; si la elegida por el usuario no está soportada, avisa y usa la preferida (`:65-85`).

**Disparadores de flush** (`:261-285`): tamaño del buffer ≥ `maxBatchSize`, ≥ `maxBufferSize`, o más de `maxBatchWaitMs` desde el primer evento. Un temporizador se programa al llegar el primer evento (`:364-366`). Sin `byteBatching`, el flush escribe el buffer completo, no un trozo de `maxBatchSize` (`:651-659`). `maxBatchSize` es un disparador, no un tope por escritura.

**Orden de escritura** (`flushBuffer`, `:625-776`): primero todos los creates en paralelo por señal (feedback con `onConflict:'ignore'`, logs, métricas, scores, spans), y después updates y luego cierres:

```ts
// mastra-storage.ts:702-728 (recortado)
this.flushCreates('feedback', createFeedbackEvents, events =>
  this.#observabilityStorage!.batchCreateFeedback({
    feedbacks: events.map(f => buildFeedbackRecord(f)), onConflict: 'ignore' }))
this.flushCreates('tracing', createSpanEvents, async events => {
  const records = events.map(t => buildCreateSpanRecord(t.exportedSpan));
  await this.#observabilityStorage!.batchCreateSpans({ records });
  this.#eventBuffer.addCreatedSpans({ records });
})
```

**Updates fuera de orden** (`flushSpanUpdates`, `:460-537`). Si el store implementa `batchUpdateUnendedSpans`, solo se difieren los updates de spans que este exportador inició y cuyo create no se ha confirmado (`isAwaitingCreate`). Los demás van directos, incluidos los de spans que inició otro proceso. Si no la implementa, se difiere todo update cuyo span aún no consta como creado (`spanExists`). El store devuelve qué spans cambiaron. `retryNotApplied` (`:547-578`) decide el resto: solo se reintenta un cierre (`span_ended`) de un span que este buffer no conoce. Un update normal no se reintenta, porque podría pisar uno más nuevo. `realtime` descarta el cierre al instante. Lo descartado emite `span-not-updatable`. El código y los docs coinciden aquí (`docs/.../exporters/mastra-storage.mdx:261-263`).

**Reintentos y backoff.** El retardo es `retryDelayMs * 2 ** (intento-1)`, es decir 500, 1000, 2000 y 4000 ms (`:323-325`). Un evento fallido vuelve al buffer con `retryCount+1` (`event-buffer.ts:149-190`) y se descarta cuando supera `maxRetries`: la política es "5 intentos totales", igual que dice el doc (`mastra-storage.mdx:255-256`). Cada descarte emite un drop event `retry-exhausted`.

**Tope y política de descarte.** No hay descarte por tamaño. `maxBufferSize` solo fuerza un flush de emergencia (`:267-270`). La única vía de pérdida es agotar reintentos (inferido: con el store caído y tráfico continuo, cada evento nuevo dispara un flush fallido que incrementa el `retryCount` de todo lo pendiente, así que el buffer se vacía por reintentos, no por un límite).

**Store no listo.** `_exportTracingEvent` llama a `ensureInitialized()` en cada evento. Si el store de observabilidad no existe, retorna con un log de debug y el evento se pierde sin drop event (`:790-796`). Al recuperarse loguea "recovered" (`:235-240`). Si el dominio es local y hay `MASTRA_DEPLOYMENT_ID`, se desactiva (`storage-platform-policy.ts`). Si el store lanza un `*_NOT_IMPLEMENTED`, la señal se marca no soportada y se emiten drops `unsupported-storage` en adelante (`:427-437,511-521`).

**Scores y feedback** (`:840-894`). No van directo al buffer. Primero `resolveStorageAnnotation` busca el trace con `getTrace` en una ventana de reintentos de `[0,100,250,500,1000,2000,2000]` ms, y fuerza un flush de spans tras el primer intento (`storage-annotation.ts:7,41-69`). Si el trace no aparece, el evento se descarta con un warning. Las escrituras de un mismo `feedbackId` se serializan con `KeyedQueue` (`keyed-queue.ts`). El cambio de `reviewStatus` vacía antes el buffer y luego hace `UPDATE`.

**Cierre.** `flush()` espera anotaciones pendientes y hace hasta `MAX_FLUSH_ROUNDS = 3` rondas (`:104,906-948`). `shutdown()` limpia temporizadores, da un último intento a los cierres retenidos, vacía y emite drops por lo que quede (`:950-977`).

### 3.3 Tabla de spans en libsql/SQLite

**Definición.** El esquema no es DDL escrito a mano: sale de un Zod (`spanRecordSchema`, `packages/core/src/storage/domains/observability/tracing.ts:115-185`) convertido por `buildStorageSchema` (`packages/core/src/storage/types.ts:2573-2626`) y expuesto como `SPAN_SCHEMA` (`packages/core/src/storage/constants.ts:201`). La tabla se llama `mastra_ai_spans` (`constants.ts:12`). Mapeo de tipos (`stores/libsql/src/storage/db/index.ts:803-818`): `text`→TEXT, `timestamp`→TEXT (ISO-8601), `boolean`→INTEGER, `float`→REAL, `integer`→INTEGER, `jsonb`→TEXT.

El `CREATE TABLE` se arma así (`db/index.ts:853-878`):

```ts
const columnDefinitions = Object.entries(schema).map(([colName, colDef]) => {
  const type = this.getSqlType(colDef.type);
  const nullable = colDef.nullable === false ? 'NOT NULL' : '';
  const primaryKey = colDef.primaryKey && !compositePKSet?.has(colName) ? 'PRIMARY KEY' : '';
  return `"${colName}" ${type} ${nullable} ${primaryKey}`.trim();
});
if (tableName === TABLE_SPANS) {
  tableConstraints.push('UNIQUE (spanId, traceId)');
}
const sql = `CREATE TABLE IF NOT EXISTS ${parsedTableName} (\n  ${allDefinitions}\n)`;
```

**No hay clave primaria declarada.** `buildStorageSchema` nunca marca `primaryKey`, así que la identidad es el `UNIQUE (spanId, traceId)` más el índice único `mastra_ai_spans_spanid_traceid_idx` (`db/index.ts:872-874,971`) sobre el `rowid` implícito de SQLite.

**Columnas** (tipos leídos del Zod y del mapeo; el orden exacto es el de declaración del esquema y el "NOT NULL" se infiere de los campos no `nullish`, ambos (inferido)):

| Grupo | Columnas | Tipo SQLite |
|---|---|---|
| Identidad | `traceId`, `spanId`, `name`, `spanType` | TEXT NOT NULL |
| Estado | `isEvent` | INTEGER NOT NULL |
| Tiempo | `startedAt` (NOT NULL), `endedAt` | TEXT (ISO) |
| Jerarquía | `parentSpanId` (null = raíz), `externalParentSpanId`, `resumedFromSpanId` | TEXT |
| Entidad | `entityType/Id/Name/VersionId`, `parentEntity*`, `rootEntity*` | TEXT |
| Contexto | `userId`, `organizationId`, `resourceId`, `runId`, `sessionId`, `threadId`, `requestId`, `environment`, `serviceName`, `source`, `experimentId` | TEXT |
| JSON | `scope`, `metadata`, `tags`, `attributes`, `links`, `input`, `output`, `error`, `requestContext`, `stopReasonContext` | TEXT con `jsonb()` |
| Previews | `inputPreview`, `outputPreview`, `errorPreview` | TEXT |
| Modelo y resultado | `model`, `provider`, `outcome`, `stopReason` | TEXT |
| Métricas | `timeToFirstChunkMs`, `timeToFirstTokenMs` (REAL), `errorCount` (INTEGER) | |
| Auditoría | `createdAt` (NOT NULL), `updatedAt` | TEXT |

**Índices** (`db/index.ts:971,986-993`):

```sql
CREATE UNIQUE INDEX IF NOT EXISTS "mastra_ai_spans_spanid_traceid_idx" ON "mastra_ai_spans" ("spanId", "traceId")
CREATE INDEX IF NOT EXISTS "mastra_ai_spans_roots_started_at_idx" ON "mastra_ai_spans" ("startedAt" DESC) WHERE "parentSpanId" IS NULL
CREATE INDEX IF NOT EXISTS "mastra_ai_spans_trace_started_at_idx" ON "mastra_ai_spans" ("traceId", "startedAt")
CREATE INDEX IF NOT EXISTS "mastra_ai_spans_roots_thread_started_at_idx" ON "mastra_ai_spans" ("threadId", "startedAt" DESC) WHERE "parentSpanId" IS NULL
```

El comentario del código justifica los tres índices de lectura: sin ellos, la lista de trazas (`WHERE parentSpanId IS NULL ORDER BY startedAt DESC`) y el detalle (`WHERE traceId = ? ORDER BY startedAt`) hacen full scan con B-tree temporal (`db/index.ts:977-984`). No hay índices por entidad, tags, estado ni metadata: esos filtros recorren la tabla.

**JSON.** Las columnas `jsonb` se escriben con `jsonb(?)` y un `safeStringify` previo (`db/utils.ts:277,308-310`) y se leen con `json("col") as "col"` (`db/utils.ts:107`). Aunque la columna se declara TEXT, SQLite guarda el binario JSONB. Fechas: se serializan con `toISOString()`.

**Inserción.** `INSERT OR REPLACE INTO` (`db/utils.ts:282`): un create repetido para el mismo `(spanId, traceId)` reemplaza la fila. Las escrituras van en `client.batch(..., 'write')` bajo un lock de cliente (`db/index.ts:441`), con reintento solo ante errores de bloqueo (`SQLITE_BUSY`/`LOCKED`), 5 intentos y backoff de 100 ms duplicándose (`db/index.ts:197-198`, `db/utils.ts:133-141,190-244`).

**Actualización al cerrar.** `buildUpdateSpanRecord` (`packages/core/src/storage/domains/observability/record-builders.ts:285-298`) arma `name, scope(null), attributes, metadata, links, endedAt, input, output, error` más las columnas nativas. `batchUpdateUnendedSpans` (`libsql/.../observability/index.ts:646-668`) ejecuta un `UPDATE` con clave `{spanId, traceId, endedAt: null}` y mira `rowsAffected` por sentencia (`db/index.ts:545-587`). Un span ya cerrado queda inmutable y se informa como "no aplicado" (la traducción de `endedAt: null` a `IS NULL` la infiero de `prepareWhereClause`, que no leí).

**Estrategias efectivas.** El libsql solo sobreescribe el getter deprecado `tracingStrategy` (`libsql/.../index.ts:128-136`: `batch-with-updates` preferida; `batch-with-updates` e `insert-only` soportadas). El exportador lee `observabilityStrategy` (`mastra-storage.ts:71`), cuyo default en la base es `preferred:'batch-with-updates'` y `supported:['realtime','batch-with-updates','insert-only']` (`packages/core/src/storage/domains/observability/base.ts:228-236`). **Código y docs discrepan**: la tabla de docs dice que libsql soporta solo dos estrategias (`mastra-storage.mdx:190`), pero por el código también aceptaría `realtime`. Lo mismo vale para ClickHouse legacy (docs: `insert-only`; la ruta de código elegiría `batch-with-updates`), inferido de leer los getters sin ejecutarlos.

### 3.4 Tablas de DuckDB

Fuente: `stores/duckdb/src/storage/domains/observability/ddl.ts`. Estrategia única `event-sourced` (`index.ts:260-268`). No hay ningún `CREATE INDEX` en el DDL del dominio; los `PRIMARY KEY` son el único índice. Cada tabla lleva `cursorId BIGINT` poblado con `nextval('<tabla>_cursor_id_seq')` para el polling por delta.

**`span_events`** (`ddl.ts:35-117`), sin clave primaria, sin unicidad:

| Grupo | Columnas |
|---|---|
| Evento | `eventType VARCHAR NOT NULL` (`'start'` o `'end'`), `timestamp TIMESTAMP NOT NULL`, `cursorId` |
| IDs | `traceId`, `spanId` (NOT NULL), `parentSpanId`, `experimentId` |
| Entidad y contexto | los mismos campos que en libsql, como VARCHAR; `requestContext JSON` |
| Escalares | `name`, `spanType`, `isEvent BOOLEAN`, `endedAt TIMESTAMP`, `timeToFirstChunkMs DOUBLE`, `model`, `provider`, `outcome`, `stopReason`, `timeToFirstTokenMs DOUBLE`, `errorCount INTEGER` |
| JSON (tipo `JSON`) | `attributes`, `metadata`, `tags`, `scope`, `links`, `input`, `output`, `error`, `stopReasonContext` |
| Previews | `inputPreview`, `outputPreview`, `errorPreview`, y `hasInputPayload`, `hasOutputPayload`, `hasErrorPayload BOOLEAN` |

**Cómo se reconstruye el estado actual de un span.** Por cada span hay una fila `start` (con `timestamp = startedAt`) y, si el span terminó, una fila `end` con el payload completo (`tracing.ts:850-960`). Un `span_ended` también escribe una fila `start`: `createSpan` y `batchCreateSpans` añaden `end` cuando `endedAt` existe (`:965-985`). La lectura es una agregación por `(traceId, spanId)`:

```sql
-- tracing.ts:125-128, 149-157, 199
arg_max(<col>, timestamp) FILTER (WHERE <col> IS NOT NULL [AND <col> <> 'null']) as <col>
...
coalesce(min(timestamp) FILTER (WHERE eventType = 'start'), min(timestamp)) as startedAt
FROM span_events  WHERE traceId = ?  GROUP BY traceId, spanId
```

Es decir: para cada columna, el último valor no nulo por `timestamp`, y `startedAt` es la fila `start` más antigua. Así el cierre aporta los campos finales sin borrar los que solo traía el inicio. Hay variantes `_LIGHT` (solo campos de línea de tiempo) y `_LIGHT_LIST` (suma `metadata` y previews, `tracing.ts:203-250`). Las listas paginadas eligen primero las anclas desde filas `start` crudas y reconstruyen solo esas (`tracing.ts:290-310,1064-1100`).

**`score_events`** (`ddl.ts:225-276`): `scoreId VARCHAR NOT NULL PRIMARY KEY`, `timestamp`, `cursorId`, `traceId`, `spanId`, `experimentId`, `scoreTraceId`, el bloque de entidad, el bloque de contexto (`userId`…`serviceName`, `executionSource`), `scorerId NOT NULL`, `scorerVersion`, `source`, `scoreSource`, `score DOUBLE NOT NULL`, `reason`, y JSON `tags`, `metadata`, `scope`. `scorerName` no tiene columna propia.

**`feedback_events`** (`ddl.ts:279-336`):

| Columna | Tipo / restricción |
|---|---|
| `feedbackId` | VARCHAR NOT NULL PRIMARY KEY |
| `timestamp`, `cursorId` | TIMESTAMP NOT NULL, BIGINT |
| `traceId`, `spanId`, `experimentId` | VARCHAR (traceId admite NULL tras la migración, `ddl.ts:509`) |
| bloque de entidad y de contexto | igual que en scores |
| `feedbackUserId`, `sourceId` | VARCHAR |
| `reviewStatus` | VARCHAR NOT NULL DEFAULT `'needs-review'` |
| `source`, `feedbackSource` (NOT NULL), `feedbackType` (NOT NULL) | VARCHAR |
| `value` | VARCHAR NOT NULL |
| `valueString`, `valueNumber` | VARCHAR, DOUBLE |
| `comment` | VARCHAR |
| `tags`, `metadata`, `scope` | JSON |

`value` se guarda como texto (`String(f.value)`), y además se separa en `valueString` o `valueNumber` según el tipo original (`feedback.ts:349-352`). Las agregaciones usan `valueNumber`. `metric_events` (`:120-172`) y `log_events` (`:175-222`) siguen el mismo patrón con `metricId`/`logId` como clave primaria.

**"Append-only" es matizable.** Score y feedback tienen clave primaria y upsert (`ON CONFLICT (feedbackId) DO UPDATE`, `feedback.ts:82-84,364`), `reviewStatus` se cambia con `UPDATE` (`feedback.ts:492`) y hay `DELETE` (`feedback.ts:474`). Solo los spans son estrictamente de solo inserción. `batchDeleteTraces` borra de las cinco tablas en una transacción (`tracing.ts:~1000-1015`). Las migraciones son `ALTER TABLE … ADD COLUMN IF NOT EXISTS` (`ddl.ts:352-510`).

### 3.5 API del dominio `ObservabilityStorage`

Clase base en `packages/core/src/storage/domains/observability/base.ts:202-1049`. No es abstracta: cada método lanza `*_NOT_IMPLEMENTED` y cada adaptador sobreescribe lo que soporta. `getFeatures()` (`:268`) declara capacidades opcionales (lista en `:155-195`); el endpoint `GET /observability/capabilities` las expone a la UI.

| Área | Métodos |
|---|---|
| Spans (escritura) | `createSpan`, `updateSpan` (deprecado), `batchCreateSpans`, `batchUpdateSpans`, `batchUpdateUnendedSpans?`, `batchDeleteTraces` |
| Spans (lectura) | `getSpan`, `getRootSpan`, `getSpans`, `getTrace`, `getStructure` / `getTraceLight` (esqueleto sin payloads, uno delega en el otro), `getBranch`, `listBranches` |
| Trazas | `listTraces`, `listTracesLight`, `queryTraces`, `aggregateTraces`, `getTraceQueryObservedFields`, `getTraceQueryValues`, `queryThreads` |
| Spans (consulta) | `querySpans`, `aggregateSpans` |
| Logs y métricas | `batchCreateLogs`, `listLogs`, `batchCreateMetrics`, `listMetrics`, `getMetricAggregate/Breakdown/TimeSeries/Percentiles`, `getMetricNames/LabelKeys/LabelValues` |
| Descubrimiento | `getEntityTypes`, `getEntityNames`, `getServiceNames`, `getEnvironments`, `getTags` |
| Scores | `createScore`, `batchCreateScores`, `listScores`, `getScoreById`, `getScoreAggregate/Breakdown/TimeSeries/Percentiles`, `deleteScores` |
| Feedback | `createFeedback`, `replaceFeedback`, `batchCreateFeedback`, `listFeedback`, `getFeedbackById`, `updateFeedbackReviewStatus`, `getFeedbackAggregate/Breakdown/TimeSeries/Percentiles`, `deleteFeedback` |
| Control | `observabilityStrategy`, `tracingStrategy` (deprecado), `runtimeTracingStrategy`, `persistenceLocation`, `dangerouslyClearAll`, `prune` |

**`listTraces`** (`tracing.ts:824-887`). Filtros (`tracesFilterSchema`): `startedAt`, `endedAt` (rangos), `spanType`, `traceId`, status derivado (`success | error | running`), `hasChildError`, y los campos compartidos (entidad, usuario, organización, `runId`, `sessionId`, `threadId`, `requestId`, entorno, servicio, `scope`, `metadata`, `tags`). Orden por `startedAt` o `endedAt`, por defecto `startedAt DESC`. Paginación `page`/`perPage` (por defecto 0/10, máximo 100, `_internal-core/.../shared.ts:53-58`), más un modo `delta` con cursor. No existe filtro por score ni por feedback en `listTraces`.

El libsql solo implementa algunos de esos filtros. Su `listTraces` (`libsql/.../index.ts:330-575`) aplica rangos, `spanType`, entidad, usuario, `runId`/`sessionId`/`threadId`/`requestId`, `environment`/`source`/`serviceName`, `scope` y `metadata` vía `json_extract` (con clave validada por regex), `tags` vía `json_each`, `status` y `hasChildError` con subconsulta `EXISTS`. Siempre filtra `parentSpanId IS NULL`. **No** aplica `traceId`, `experimentId`, `entityVersionId`, ni `parentEntity*`/`rootEntity*`: se ignoran sin error. Tampoco soporta `mode: 'delta'`.

**"Light".** `listTracesLight` por defecto proyecta el resultado de `listTraces` (`base.ts:453-456`, `toLightSpanRecord` en `tracing.ts:718-745`) y devuelve identidad, tiempos, `status`, entidad, `threadId`, `resourceId`, `metadata`, tres previews y `outcome/stopReason`. Quita `input`, `output`, `attributes`, `tags`, `links`. En libsql no hay override: la proyección es en memoria, sin ahorro de lectura. `getTraceLight` del libsql sí lee todas las filas y descarta los campos pesados en JS (`libsql/.../index.ts:261-295`). DuckDB y PG v-next sí empujan la proyección a la consulta.

**Consulta avanzada.** `queryTraces`/`aggregateTraces` aceptan predicados con alcance `trace | spans | scores | feedback` y cuantificadores `some`/`none` (`trace-query.ts:190-222,590-596`). El registro de campos permite, por ejemplo, `scores.scorerId`, `scores.score`, `feedback.feedbackType`, `feedback.value`, `feedback.comment` (`trace-query.ts:725-748`). Es la única vía para "trazas que tienen un feedback X". Límites: 100 nodos, 12 niveles, timeout 15 s por defecto (`trace-query.ts:13-24`). La declaran DuckDB, PG v-next y ClickHouse v-next. libsql no (su `getFeatures` no existe, `base.ts:268`).

### 3.6 Retención, limpieza y migraciones

Existe retención opt-in por edad. `retention` se declara en la configuración del store (`packages/core/src/storage/base.ts:314-333`) y `storage.prune()` borra por lotes (`TableRetentionPolicy {maxAge, batchSize=1000}`, `PruneOptions {maxBatches, maxRows, pauseMs, signal}`, `packages/core/src/storage/retention.ts:28-80`). Por defecto no se borra nada ("keep forever"). Solo borra filas; no hace `VACUUM`.

- **libsql:** `retentionTables.spans = {table: mastra_ai_spans, column: 'startedAt', indexed: true}` (`libsql/.../index.ts:46-48`) y `prune` (`:90-97`). Hay que llamarlo desde un cron propio. El anclaje en `startedAt` permite borrar spans completos.
- **DuckDB:** una política por señal (`spans`, `metrics`, `logs`, `scores`, `feedback`), anclada en `timestamp`, `indexed: false` (`duckdb/.../index.ts:174-199`). Como cada span tiene varias filas con `timestamp` distinto, la poda por edad puede dejar un span a medias (inferido).
- **PG v-next:** particionado por día y `PRIMARY KEY ("traceId","spanId","endedAt")` (`pg/.../v-next/ddl.ts:~110-125`); la cabecera dice que la retención "no está implementada" pero existe `retention.ts` en esa carpeta, que no leí.
- **Tamaño:** no hay límites de tamaño de payload ni de fila. Las "previews" cortas sirven para listar sin leer los blobs. No se trunca `input`/`output`.
- **Migraciones libsql:** `migrateSpansTable` añade con `ALTER TABLE … ADD COLUMN` las columnas que falten, y exige deduplicar antes de crear el índice único: si hay duplicados lanza `MIGRATION_REQUIRED` y pide `npx mastra migrate` (`db/index.ts:910-1004`). Además `init()` repite un `alterTable` para `requestContext` (`libsql/.../index.ts:75-83`).

### 3.7 Dónde viven scores y feedback fuera del dominio de observabilidad

- **libsql no persiste feedback en ningún sitio:** ninguna ruta de `stores/libsql/src` menciona "feedback". Con libsql, un `FeedbackEvent` llega a `batchCreateFeedback`, lanza `OBSERVABILITY_STORAGE_BATCH_CREATE_FEEDBACK_NOT_IMPLEMENTED` (`base.ts:958-967`) y el exportador desactiva la señal con drops `unsupported-storage`.
- **Scores en libsql: solo por el dominio legado.** `ScoresLibSQL` (`libsql/.../domains/scores/index.ts:39-63`) usa la tabla `mastra_scorers` (`constants.ts:11`, esquema `SCORERS_SCHEMA` en `:154-199`) con `id`, `scorerId`, `traceId`, `spanId`, `runId`, `score`, `reason`, JSON del scorer y de cada paso, `input`/`output`, `entityType/Id`, `source`, etc. Es independiente de `mastra_ai_spans`: se une a un span por valor de `traceId`/`spanId`, sin clave foránea. Los métodos `saveScore`, `listScoresBySpan`, `listScoresByTrace` (`:266`, `:396-420`) son su API. Esa vía está marcada deprecada a favor de `mastra.observability.addScore()` (`packages/core/src/evals/run/index.ts:1515`, `scoreTracesWorkflow.ts:419`).
- **El camino nuevo requiere un store con `batchCreateScores`:** DuckDB, PG v-next, ClickHouse v-next, Oracle (`listScores`/`batchCreateScores` presentes) y el almacén en memoria. Con libsql, `batchCreateScores` también lanza NOT_IMPLEMENTED.

Conclusión para SQLite: un setup solo-libsql guarda scores por el dominio legado y no puede guardar feedback con el código de Mastra.

### 3.8 Lado de lectura: servidor y UI

**Rutas legadas** (`packages/server/src/server/handlers/observability.ts`): `GET /observability/traces` (`:124`), `/traces/light` (`:169`), `/traces/:traceId` (`:285`), `/traces/:traceId/light` (`:314`), `/traces/:traceId/spans/:spanId` (`:349`), `/branches` y `/traces/:traceId/branches/:spanId`, `/traces/:traceId/trajectory`, `POST /traces/delete` (`:421`, cascada a spans y señales), `POST /traces/score` (`:445`, puntuar con un scorer, "fire-and-forget"), `GET /traces/:traceId/:spanId/scores` y `/traces/:traceId/scores`. Estas dos últimas leen del store de scores legado (`getScoresStore`), no del dominio de observabilidad (`observability.ts:487-560`).

**Rutas nuevas** (`handlers/observability-shared.ts:974-1277`, `observability-new-endpoints.ts`):

| Grupo | Rutas |
|---|---|
| Trazas y spans | `POST /observability/traces/query`, `/traces/aggregate`, `/threads/query`, `/spans/query`, `/spans/aggregate`, `/traces/query/fields`, `/traces/query/values` |
| Scores | `GET/POST/DELETE /observability/scores`, `GET /scores/:scoreId`, `POST /scores/aggregate\|breakdown\|timeseries\|percentiles` |
| Feedback | `GET/POST/DELETE /observability/feedback`, `GET/PUT /feedback/:feedbackId`, `PATCH /feedback/:feedbackId/review-status`, `POST /feedback/aggregate\|breakdown\|timeseries\|percentiles` |
| Métricas y logs | `GET /observability/metrics`, `/logs`, y agregados |
| Descubrimiento y capacidades | `GET /observability/discovery/*`, `GET /observability/capabilities` |

Un handler como `UPDATE_FEEDBACK_REVIEW_STATUS` devuelve 501 si el adaptador no implementa los métodos (`observability-new-endpoints.ts:1654-1676`).

**UI** (`packages/playground-ui/src/domains/traces/`, hooks en `client-sdks/react/src/hooks/traces/`). Los componentes y hooks muestran las vistas y consultas necesarias:

- **Lista de trazas** con columnas configurables (`use-traces-list-source.ts`, `trace-list-columns.ts`), filtros por predicado (`trace-predicate-expression.ts`) y histograma (`use-traces-histogram.ts`). Usa `queryTraces`, `listTracesLight` y `aggregateTraces`.
- **Árbol y línea de tiempo de spans** (`trace-span-tree.tsx`, `trace-span-timeline.tsx`): cargan el esqueleto con `getTraceLight` y, al seleccionar un span, el detalle con `getSpan` (`use-span-detail.ts`, `use-trace-light-spans.ts`).
- **Panel de payload** (`span-payload/`), uso de tokens (`span-token-usage.tsx`), resultado (`span-outcome.tsx`).
- **Feedback por traza o span** (`use-trace-feedback.tsx`, `use-span-feedback.tsx`, `use-create-feedback.tsx`) con opciones para borrar y para cambiar el estado de revisión (`components/feedback-options.ts`).
- **Scores por span o traza** (`use-trace-span-scores.ts`, `use-trace-scores.ts`).

### 3.9 Qué copiar y qué es excesivo para SQLite local

**Copiar:**

- **Una fila por span, con índice único `(traceId, spanId)`,** e `INSERT OR REPLACE` idempotente. Para nuestro caso, una "sugerencia" es la unidad natural.
- **Previews de texto cortos** (`inputPreview`, `outputPreview`) junto al payload: la lista nunca lee los blobs.
- **Separar `value` en `valueString`/`valueNumber`** más el texto original. Permite agregar valores numéricos y conservar correcciones textuales.
- **Feedback y scores como tablas propias con clave `feedbackId`/`scoreId` y upsert.** La identidad estable hace seguras las escrituras repetidas y los reemplazos.
- **`reviewStatus`** (`needs-review`/`reviewed`) si habrá revisión posterior de lo aceptado o rechazado.
- **`sourceId`** para enlazar con el registro de origen.
- **Estado derivado:** `status` se calcula de `error` y `endedAt`, sin columna.
- **Índices parciales** `WHERE parentSpanId IS NULL` para la lista y `(traceId, startedAt)` para el detalle.
- **Columnas nativas de modelo y resultado** (`model`, `provider`, `outcome`, `stopReason`, `timeToFirstTokenMs`, `errorCount`) y la versión de entidad (`entityVersionId`). Esto último sirve directamente para comparar versiones de prompt.
- **Retención por edad como función explícita y por lotes,** sin tareas ocultas.
- **Declarar capacidades por método** (`getFeatures`): el patrón evita romper adaptadores incompletos.

**Excesivo para una app local:**

- **El modelo de eventos con búfer, cuatro estrategias, reintentos con retención de cierres y buffer por bytes:** existe por procesos distribuidos y agentes duraderos. Con un solo proceso y SQLite (modo WAL), una escritura directa por sugerencia (o un lote corto) basta.
- **Más de 40 columnas de contexto** (jerarquía de entidades, organización, sesión, `scope`).
- **Las tablas de logs, métricas, descubrimiento, agregados, percentiles, series temporales y el lenguaje de predicados.**
- **El esquema derivado de Zod sin clave primaria declarada:** preferible un `PRIMARY KEY` real.
- **DuckDB como reconstrucción por `arg_max`:** útil en OLAP, innecesario si la fila se actualiza en sitio.

### Dudas abiertas

- No leí `prepareWhereClause` ni `unwrapSchema`: la traducción de `endedAt: null` a `IS NULL` y las restricciones `NOT NULL` exactas de `mastra_ai_spans` son inferencias. Tampoco vi el DDL generado en ejecución ni el orden real de columnas.
- No confirmé si el store compuesto añade una capa que cambie la estrategia elegida para libsql/ClickHouse (discrepancia entre `tracingStrategy` y `observabilityStrategy`, §3.3).
- No leí `stores/pg/.../v-next/retention.ts` ni el DDL de feedback/score de PG v-next, ni los almacenes ClickHouse, Mongo, MSSQL, MySQL, Oracle, DSQL y Spanner más allá de su estrategia declarada.
- No verifiqué el comportamiento de poda de DuckDB sobre spans con varias filas.
- No leí `inmemory.ts` (2689 líneas), `ObservabilityBus` (`observability/mastra/src/bus/`) ni la ruta `MastraPlatformExporter`.
- De la UI solo identifiqué hooks y componentes por nombre de archivo; no leí su código para confirmar las consultas exactas por vista.


## 4. Feedback, puntuaciones, scorers, datasets y experimentos

Todas las rutas son relativas a la raíz del repo `mastra-ai/mastra`. Lo que no leí en el código se marca "(inferido)". Donde la documentación y el código discrepan, prevalece el código.

### 4.1 Feedback de extremo a extremo

**Tipos.** El feedback tiene tres formas, una por capa:

- `FeedbackInput` es lo que entrega quien llama (`packages/core/src/observability/types/feedback.ts:12-50`).
- `ExportedFeedback` es lo que viaja por el bus de eventos (`feedback.ts:64-123`). Añade `feedbackId` (generado al emitir), `timestamp`, `traceId`, `spanId`, `reviewStatus` y `correlationContext`.
- `FeedbackRecord` es lo que se persiste (`packages/_internal-core/src/storage/domains/observability/feedback.ts:68-137`).

```ts
export interface FeedbackInput {
  feedbackSource?: string;      // "user", "admin", "qa"   (source/userId están @deprecated)
  feedbackType: string;         // "thumbs", "rating", "correction"
  value: number | string;       // "up"/"down", 1-5, texto de corrección
  comment?: string;
  sourceId?: string;            // "source record identifier this feedback is linked to"
  feedbackUserId?: string;
  metadata?: Record<string, unknown>;
}
```
(`feedback.ts:12-50`, abreviado)

El registro persistido añade `reviewStatus: 'needs-review' | 'reviewed'` (`feedback.ts:101`, `_internal-core/.../feedback.ts:68-107`) y todos los `contextFields` de entidad, usuario, sesión, hilo, entorno, `experimentId` y `tags`. `CorrelationContext` está en `packages/core/src/observability/types/core.ts:49-82`.

**Vías de envío.** Hay cinco:

1. `mastra.observability.addFeedback({ traceId, spanId?, correlationContext?, feedback })` (`observability/mastra/src/default.ts:316-326`). Si no hay `traceId` ni `correlationContext`, retorna en silencio. La documentación lo muestra en `docs/src/content/en/docs/observability/feedback.mdx`.
2. `recordedSpan.addFeedback()` y `recordedTrace.addFeedback()`. Los objetos se obtienen con `getRecordedTrace({traceId})` (`default.ts:274-301`; implementación en `observability/mastra/src/recorded.ts:285` y siguientes). Las interfaces públicas declaran únicamente `addScore` y `addFeedback` (`packages/core/src/observability/types/tracing.ts:1893-1899` y `1938-1944`). El objeto recorded no expone lecturas de feedback; se lee desde el almacenamiento.
3. Escritura directa al almacén: `observabilityStore.createFeedback({feedback, onConflict?})` y `batchCreateFeedback` (`packages/core/src/storage/domains/observability/base.ts:901-960`).
4. HTTP, con rutas definidas en `packages/server/src/server/handlers/observability-shared.ts:1111-1141`:
   - `POST /observability/feedback` (crear).
   - `PUT /observability/feedback/:feedbackId` (reemplazar).
   - `PATCH /observability/feedback/:feedbackId/review-status`.
   - `DELETE /observability/feedback` (por lista de ids).
   - `GET /observability/feedback` y `GET /observability/feedback/:feedbackId`.
5. SDK cliente, en `client-sdks/client-js/src/resources/observability.ts:649-750`: `createFeedback`, `replaceFeedback`, `getFeedback`, `listFeedback`, `deleteFeedback`, `updateFeedbackReviewStatus` y las cuatro consultas analíticas. El cliente genera `feedbackId` (uuid) y `timestamp` si faltan (líneas 666-677).

El handler `CREATE_FEEDBACK` (`observability-new-endpoints.ts:1502-1552`) sobrescribe `feedbackUserId` con el usuario autenticado si existe. Fuerza `reviewStatus` a `'needs-review'` por defecto, escribe con `onConflict: 'ignore'` y vuelve a notificar a los exportadores en los reintentos.

**A qué apunta.** El objetivo es `traceId` + `spanId` opcional. No hay nada más fino que un span. El cuerpo HTTP exige un `traceId` no vacío (`_internal-core/.../feedback.ts:172-182`). El registro de almacenamiento admite `traceId` nulo. Un feedback sin `spanId` queda anclado a la traza; en el exportador de almacenamiento resuelve contra el span raíz (`recorded.ts:161-193`).

**Varios por span, y actualización.**

- El único identificador único es `feedbackId` (en DuckDB, `feedbackId VARCHAR NOT NULL PRIMARY KEY`, `stores/duckdb/src/storage/domains/observability/ddl.ts:278-286`). No hay unicidad por `(spanId, tipo, usuario)`, así que un span admite tantos feedbacks como se quiera.
- **Contradice la primera pasada:** no es solo de adición. El comentario del DDL dice "append-only", pero el código admite tres mutaciones:
  - `replaceFeedback` (evento `feedback_replacement`) hace un reemplazo completo conservando `feedbackId`, `traceId`, `timestamp` y tenant. Cualquier cambio de esos campos lanza `OBSERVABILITY_FEEDBACK_IDENTITY_CONFLICT` (`base.ts:916-951`; `types/feedback.ts:135-146`).
  - `updateFeedbackReviewStatus` (`default.ts:347`).
  - `deleteFeedback` (hasta 1000 ids por llamada, `_internal-core/.../feedback.ts:247-259`).
- `createFeedback` con `onConflict: 'replace'` actúa como upsert por `feedbackId` (`inmemory.ts:2309-2328`; DuckDB usa `FEEDBACK_UPSERT_CLAUSE`, `duckdb/.../feedback.ts:364`).

**Exportación y almacenamiento.**

- Los eventos pasan por `ObservabilityBus` y llegan a cada exportador de forma independiente (`feedback.mdx`; `observability/mastra/src/exporters/default.ts:466-525`).
- El exportador de almacenamiento (`storage-annotation.ts:35-66`) reintenta hasta 7 veces con esperas de 0 a 2 s (`LOOKUP_DELAYS_MS`) para localizar la traza o el span. Con eso hereda el contexto y los metadatos del span (`recorded.ts:161-193`). Si no lo logra, omite la escritura local.
- PostHog y Datadog reenvían el feedback como eventos nativos (`feedback.mdx`).
- Las claves por defecto de `metadata` se heredan del span y se combinan con las del feedback (`mergeMetadata`, `recorded.ts:29-37`, `buildFeedbackEvent` en `recorded.ts:124-152`).
- **Soporte por almacén.** La clase base lanza `..._NOT_IMPLEMENTED` en todos los métodos de feedback y score (`base.ts:797-960`). Implementan feedback `inmemory`, `stores/duckdb`, `stores/pg/.../observability/v-next` y `stores/clickhouse/.../observability/v-next`. En `stores/libsql/src` no hay ninguna aparición de "feedback" (grep sin resultados): el dominio `observability` de LibSQL solo guarda spans (`stores/libsql/src/storage/domains/observability/index.ts:1-60`, tabla `TABLE_SPANS`).

**Lectura y agregación.**

- `listFeedback` pagina, y también tiene modo delta/polling (`listFeedbackArgsSchema`, `_internal-core/.../feedback.ts:313-345`). Los filtros (`feedbackFilterSchema`, líneas 291-296) son `feedbackType` (uno o varios), `feedbackSource`, `feedbackUserId`, `reviewStatus` y los filtros comunes de `commonFilterFields` (`shared.ts:383-408`): `traceId`, `spanId`, entidad, versión de entidad, `experimentId`, `threadId`, `tags`, etc. **No hay filtro por `sourceId` ni por `metadata`.**
- Analítica: `getFeedbackAggregate` (`sum|avg|min|max|count|count_distinct|last`, con `comparePeriod`), `getFeedbackBreakdown` (con `groupBy`), `getFeedbackTimeSeries` y `getFeedbackPercentiles` (`feedback.ts:351-420`; `shared.ts:206`). Solo operan sobre valores numéricos: DuckDB guarda `value` como texto y además `valueNumber` / `valueString` (`ddl.ts:326-331`, `duckdb/.../feedback.ts:193`).

**¿Puede el modelo expresar "el autor aceptó la sugerencia 3 de 7 de esta salida del LLM"?**

No como concepto de primera clase. La unidad más fina es el span. No hay campo de parte, índice ni ruta dentro de la salida del span. Con lo que existe se puede codificar así:

- **Objetivo:** `traceId` + `spanId` del span `MODEL_GENERATION` que produjo las sugerencias.
- **Un feedback por sugerencia:** `feedbackType: 'suggestion-decision'`, `value: 1 | 0` (o `'accepted'|'rejected'`; numérico permite agregar con `avg`), `sourceId: <id estable de la sugerencia>` y `metadata: { suggestionIndex: 3, suggestionCount: 7, ... }`.
- **Idempotencia y cambio de opinión:** `feedbackId` determinista (por ejemplo `${spanId}:${suggestionId}`) más `replaceFeedback` conserva `timestamp` y `traceId` (inferido a partir de `base.ts:916-951`, no probado con ese patrón de id).
- **Limitación leída en el código:** como no se filtra por `sourceId` ni `metadata`, para encontrar "la decisión sobre la sugerencia X" hay que listar por `spanId` y filtrar en cliente (inferido de `feedbackFilterSchema`).
- **Alternativa (inferido, Mastra no hace esto):** abrir un span hijo por sugerencia y apuntar el feedback a ese `spanId`. Resuelve el apuntado fino a costa de multiplicar spans.

### 4.2 Puntuaciones (scores) de extremo a extremo

**`ScoreInput`** (`packages/core/src/observability/types/scores.ts:13-51`):

```ts
export interface ScoreInput {
  scorerId: string;  scorerName?: string;  scorerVersion?: string;
  scoreSource?: string;       // "manual" | "automated" | "experiment"  (source @deprecated)
  score: number;              // "typically 0-1 or 0-100"
  reason?: string;
  scoreTraceId?: string;      // traza de la propia ejecución del scorer
  targetEntityType?: EntityType;
  metadata?: Record<string, unknown>;
  experimentId?: string;      // @deprecated: se deriva del objetivo
}
```

`ExportedScore` añade `scoreId`, `timestamp`, `traceId`, `spanId` y `correlationContext` (`scores.ts:65-121`). El registro persistido `scoreRecordSchema` (`_internal-core/.../scores.ts:53-95`) repite esos campos más los `contextFields`.

**Dos rutas distintas, no una:**

| | Ruta nueva (observabilidad) | Ruta antigua ("legacy") |
|---|---|---|
| API | `mastra.observability.addScore()` (`default.ts:303-314`) | `ScoresStorage.saveScore(ScoreRowData)` (`packages/core/src/storage/domains/scores/base.ts:21-40`) |
| Forma | evento ligero: puntuación, motivo, enlaces y contexto | fila pesada: `input`, `output`, prompts y resultados de cada paso (`packages/core/src/evals/types.ts:173-225`) |
| Tabla | dominio `observability` (solo DuckDB/PG/ClickHouse/memoria) | `mastra_scores`/`TABLE_SCORERS` (`storage/constants.ts:154-199`), disponible en LibSQL |
| Rutas HTTP | `/observability/scores` (`observability-shared.ts:1050-1073`) | `/scores/...` (`routes/scorers.ts`, `handlers/scores.ts:186-340`) |
| Fuente | `ScorerScoreSource = 'live'\|'trace'\|'experiment'` (`core.ts:137`) | `ScoringSource = 'LIVE'\|'TEST'` (`evals/types.ts:20`) |

La marca de obsolescencia está en el código: `validateAndSaveScore` se anota `@deprecated Legacy scores-store path` (`packages/core/src/mastra/hooks.ts:195-197`), y `scoreTracesWorkflow.ts:421` y `attachScoreToSpan` (`:456`) lo repiten.

**Dos matices que la primera pasada no recogía.**

1. `MastraScorer.run()` emite siempre el score nuevo con `addScore` si hay un número y no se desactiva con `_internal.emitObservabilityScore === false` (`packages/core/src/evals/base.ts:1222-1262`). El comentario de `hooks.ts:123-126` lo confirma. Después, el hook de scoring en vivo y `scoreTrace` guardan además la fila legacy. Hay doble escritura.
2. La ruta legacy sigue en uso activo. `compareExperiments` lee de `scoresStore.listScoresByRunId` (`datasets/experiment/analytics/compare.ts:104-105`), no del dominio de observabilidad. La comparación entre experimentos depende por tanto de la ruta marcada como deprecada.

**Cómo enlaza una puntuación con traza, span y experimento.**

- `traceId`/`spanId` van en el evento. `scorer.run()` los toma de `targetTraceId`/`targetSpanId`, o de `targetCorrelationContext` (`base.ts:1226-1236`).
- `experimentId` entra por `correlationContext.experimentId` (`datasets/experiment/scorer.ts:356-362`).
- La ejecución del propio scorer queda en `scoreTraceId`, que apunta a otra traza (la del span `SCORER_RUN`).
- En la ruta legacy, el `runId` de la fila es el `experimentId` y el `entityId` es el id del item del dataset (`compare.ts:190-210`). También hay `batchId`, `datasetId` y `datasetItemId` (`evals/types.ts:208-216`).
- `attachScoreToSpan` añade un enlace `{type:'score', scoreId, scorerId, score}` a `span.links`, pero ignora el fallo en almacenes basados en eventos como DuckDB (`scoreTracesWorkflow.ts:456-495`).

### 4.3 Scorers

**API de definición.** `createScorer(config)` devuelve un `MastraScorer` (`packages/core/src/evals/base.ts:2032-2060`). La configuración (`ScorerConfig`, `base.ts:170-195`) lleva `id`, `name`, `description`, `judge` (modelo e instrucciones), `type` (atajo `'agent'` o esquemas de entrada/salida) y `prepareRun`. El pipeline se encadena con cuatro métodos cuyos nombres son literales (`ScorerStepName = 'preprocess' | 'analyze' | 'generateScore' | 'generateReason'`, `base.ts:324`):

```ts
createScorer({ id, name, description, judge: { model, instructions }, type: 'agent' })
  .preprocess({ description, outputSchema, createPrompt: ({ run }) => ... })
  .analyze({ description, outputSchema, createPrompt: ({ run, results }) => ... })
  .generateScore(({ results }) => number)
  .generateReason({ description, createPrompt: ({ run, results, score }) => ... })
```
(`packages/evals/src/scorers/llm/answer-relevancy/index.ts:39-110`)

Cada paso puede ser una función de código o un objeto de prompt (`PromptObject`: `description`, `outputSchema`, `createPrompt`, `judge?`), que se ejecuta contra el LLM juez (`base.ts:252-267`, `1267-1300`). Solo `generateScore` es obligatorio; `run()` lanza `MASTR_SCORER_FAILED_TO_RUN_MISSING_GENERATE_SCORE` sin él (`base.ts:1045-1056`). Un paso puede devolver `notScorable()` y la ejecución termina sin score (`evals/not-scorable.ts`; tratado en `hooks.ts:90-103`). Los pasos se ejecutan como un workflow interno de Mastra (`base.ts:1296-1330`).

**Cómo recibe el scorer lo que juzga.** `scorer.run(input: ScorerRun)` (`base.ts:197-262`):

```ts
interface ScorerRun<TInput, TOutput> {
  runId?: string;  input?: TInput;  output: TOutput;  groundTruth?: any;
  expectedTrajectory?: TrajectoryExpectation;
  requestContext?: Record<string, any> | RequestContext;
  requestContextKeys?: string[];            // qué claves persistir en el span para repetir
  scoreSource?: 'live'|'trace'|'experiment';
  targetScope?: 'span'|'trajectory';
  targetEntityType?: EntityType;  targetTraceId?: string;  targetSpanId?: string;
  targetCorrelationContext?: CorrelationContext;  targetMetadata?: Record<string, unknown>;
}
```
`output` es obligatorio; `input`, `groundTruth` y `requestContext` son opcionales. `prepareRun` permite recortar datos antes de crear el span y de ejecutar el pipeline (`base.ts:180-190`).

**Puntuación en vivo (durante la ejecución).**

- Se configura por agente o workflow como `scorers: { nombre: { scorer, sampling, filter } }` (`MastraScorerEntry`, `base.ts:2062-2071`; ejemplo en `docs/.../evals/overview.mdx:58-62`).
- Cuando termina una generación de agente, `agent.ts:8746-8770` llama a `runScorer` por cada scorer, sin `await`, con `source: 'LIVE'`.
- `runScorer` (`packages/core/src/evals/hooks.ts:22-146`) hace, en este orden:
  1. Sale si el span ya fue rechazado por el muestreo de trazas (`isValid === false`, `hooks.ts:61`).
  2. Aplica `filter` (predicado declarativo sobre contexto; falla cerrado).
  3. Aplica el muestreo.
  4. Lanza el hook `onScorerRun` (`AvailableHooks.ON_SCORER_RUN`, `packages/core/src/hooks/index.ts:9`).
- Muestreo (`hooks.ts:96-110`): `sampling` es `{type:'none'} | {type:'ratio', rate}` (`evals/types.ts:13`). El criterio es determinista por traza:

```ts
const samplingKey = currentSpan?.traceId ?? runId;
shouldExecute = hashToUnitInterval(samplingKey) < scorerObject.sampling.rate;
```
`hashToUnitInterval` usa SHA-256 y 48 bits (`hooks.ts:15-19`). Un tipo de muestreo desconocido falla cerrado, es decir, no puntúa.
- `createOnScorerHook` (`packages/core/src/mastra/hooks.ts:21-141`) ejecuta `scorer.run({... scoreSource: 'live', targetScope: 'span', targetTraceId, targetSpanId ...})` con el span actual como objetivo, y luego guarda la fila legacy. Respeta `hideInput`/`hideOutput` de la traza (`REDACTED_SCORE_VALUE`, `hooks.ts:147-186`).

**Cómo se traza la ejecución del scorer.** `run()` abre un span `SpanType.SCORER_RUN` (`SCORER_RUN = 'scorer_run'`, `tracing.ts:48`) con nombre `scorer run: '<id>'`, `entityType: SCORER` y atributos `scorerId`, `scorerName`, `scoreSource`, `targetScope`, `targetEntityType` (`base.ts:1073-1111`; `ScorerRunAttributes`, `tracing.ts:219-226`). La entrada del span guarda `input`, `output`, `groundTruth` y, si se pide, el `requestContext`. Cada paso abre un span hijo `SCORER_STEP` con atributos `step` y `stepType: 'function'|'prompt'` (`base.ts:1313-1330`). El `traceId` de ese span regresa como `scoreTraceId` y se guarda en el score. Es una traza propia, separada de la que se evalúa. Si el objetivo tiene `hideInput`/`hideOutput`, el span del scorer los hereda (`base.ts:1100-1105`).

### 4.4 Puntuar trazas ya guardadas

Es lo más cercano a "evaluar sobre datos grabados".

**Disparo.** `POST /observability/traces/score` con `{scorerName, targets: [{traceId, spanId?}]}` (`packages/server/src/server/handlers/observability.ts:444-483`). Responde de inmediato ("fire-and-forget") y llama a `scoreTraces({scorerId, targets, mastra})` (`packages/core/src/evals/scoreTraces/scoreTraces.ts:4-33`), que arranca el workflow interno `__batch-scoring-traces` (`scoreTracesWorkflow.ts:495-519`). El workflow usa `p-map` con concurrencia 3 (`scoreTracesWorkflow.ts:90`). Los scorers deben estar registrados en `Mastra({scorers})` (`overview.mdx:197-208`). Hay también un camino por código, `scoreTraceBatch({storage, scorer, targets, batchId?, datasetId?})` (`scoreTracesWorkflow.ts:327-414`), que acepta `datasetItemId` por objetivo.

**Qué carga y cómo lo remodela.**

1. `resolveTraceAndSpan` lee la traza completa con `observabilityStore.getTrace({traceId})`, y elige el span pedido o, si falta `spanId`, el span raíz (`parentSpanId === null`) (`scoreTracesWorkflow.ts:146-200`).
2. `buildScorerRun` (`scoreTracesWorkflow.ts:436-451`):
   - Si el scorer es `type === 'agent'`, llama a `transformTraceToScorerInputAndOutput(trace)` (`scoreTraces/utils.ts:336-407`). Exige un span raíz `agent_run` con salida y un hijo `model_generation`. Reconstruye mensajes de entrada, mensajes recordados, mensajes de sistema (del span LLM) y las invocaciones de herramientas, y devuelve `{input: {inputMessages, rememberedMessages, systemMessages, ...}, output: [MastraDBMessage]}`.
   - Para cualquier otro scorer usa tal cual `{ input: span.input, output: span.output }`.
3. `runScorerForTrace` llama a `scorer.run` con `scoreSource: 'trace'`, `targetScope: 'span'`, `targetEntityType` derivado del span, `targetTraceId`/`targetSpanId`, y propaga `organizationId`/`resourceId` del span (`scoreTracesWorkflow.ts:210-250`).
4. `scoreTraceTarget` guarda la fila legacy con `source: 'TEST'`, `entityType: span.spanType` y `entity: {traceId, spanId}`; también pone `batchId`, `datasetId`, `datasetItemId` si se dieron (`scoreTracesWorkflow.ts:274-325`).

Como `scorer.run` ya emite el score por `addScore`, el resultado queda anclado a la traza original tanto en la ruta nueva como en la legacy (ver 4.2).

### 4.5 Scorers prediseñados (`packages/evals/src/scorers/`)

Exportados desde `code/index.ts` y `llm/index.ts`. Todos se crean con `createScorer`.

**Basados en código (sin LLM):**

- `createCompletenessScorer`, `createTextualDifferenceScorer`, `createKeywordCoverageScorer`, `createContentSimilarityScorer`, `createToneScorer` (usa la librería `sentiment`, `code/tone/index.ts:2`).
- `createToolCallAccuracyScorerCode`, `createTrajectoryAccuracyScorerCode` y `createTrajectoryScorerCode`.
- Comprobaciones puras en `code/checks/index.ts`: `includes`, `excludes`, `equals`, `matches`, `similarity`, `calledTool`.

**Evaluados por LLM (`judge: { model, instructions }`):**

- `createAnswerRelevancyScorer`, `createAnswerSimilarityScorer`, `createBiasScorer`, `createToxicityScorer`, `createHallucinationScorer`, `createFaithfulnessScorer`.
- `createContextPrecisionScorer`, `createContextRecallScorer`, `createContextRelevanceScorerLLM`, `createNoiseSensitivityScorerLLM`.
- `createPromptAlignmentScorerLLM`, `createSummarizationScorer`, `createRubricScorer`, `createMultiTurnJudgeScorer`.
- `createToolCallAccuracyScorerLLM`, `createTrajectoryAccuracyScorerLLM`.

Además existen scorers guardados en base de datos: `StorageScorerDefinitionSnapshotType` define `type: StoredScorerType` (`'llm-judge'` o un preset), `model`, `instructions`, `scoreRange`, `presetConfig` y `defaultSampling` (`packages/core/src/storage/types.ts:1058-1080`). Son versionados (`VersionedStorageDomain`, `scorer-definitions/base.ts:60-90`) y los experimentos fijan la versión de cada uno al crearse (`Experiment.scorerVersions`, `types.ts:3167-3172`).

### 4.6 Datasets y experimentos

**Modelo de datos** (`packages/core/src/storage/types.ts`):

- `DatasetRecord` (2695-2718): `id`, `name`, `inputSchema`, `groundTruthSchema`, `requestContextSchema`, `targetType`, `targetIds`, `scorerIds`, `version` y tenencia.
- `DatasetItem` (2755-2776): `input`, `groundTruth`, `expectedTrajectory`, `toolMocks`, `scorerIds`, `requestContext`, `metadata`, `datasetVersion`, `externalId` (identidad lógica del llamador, inmutable) y `source`.
- Versionado tipo SCD-2: cada alta, edición o borrado crea una fila nueva con `validTo` e `isDeleted` (`DatasetItemRow`, 2778-2801), y una fila en `DatasetVersion` (2803-2808). `DatasetsStorage` lo describe en `storage/domains/datasets/base.ts:28-37` y expone `getItemsByVersion`, `getItemHistory` y `listDatasetVersions` (líneas 296-302).
- `Experiment` (3143-3194): `datasetId`, `datasetVersion`, `targetType`, `targetId`, `agentVersion`, `scorerIds`, `scorerVersions`, `status` (`pending|running|completed|failed`), contadores y los campos de agrupación y `provenance`.
- `ExperimentResult` (3196-3228): `experimentId`, `itemId`, `itemDatasetVersion`, `input`, `output`, `groundTruth`, `error`, `attempt`, `retryCount`, `traceId`, y campos de revisión humana `status` (`needs-review|reviewed|complete`), `tags` y `comment`.

**De traza a item de dataset.** `DatasetItemSource` es `{ type: 'csv'|'json'|'trace'|'llm'|'experiment-result'|'candidate-screener', referenceId? }` (`types.ts:2720-2723`). En el núcleo es solo una etiqueta de procedencia. La conversión real está en la interfaz de Studio: `traceAsDatasetItemValues` (`packages/playground-ui/src/domains/observability/components/trace-as-dataset-item.ts:50-81`) toma el span raíz, usa su `input` como entrada del item y su `output` como `groundTruth` inicial, deriva `toolMocks` y `expectedTrajectory` de la trayectoria, y fija `source: {type:'trace', referenceId: traceId}`. `score-as-dataset-item.ts:33` hace lo mismo desde un score. No encontré una función de servidor que cree el item desde una traza. El usuario edita los valores en un diálogo antes de guardar.

**Ejecución.** Hay tres modos:

1. `runExperiment(mastra, config)` (`datasets/experiment/index.ts:136`), o `dataset.startExperiment()` / `startExperimentAsync()` (`dataset.ts:411-515`). `ExperimentConfig` (`experiment/types.ts:145-290`) acepta `datasetId` o `data` en línea; un objetivo registrado (`targetType`: `agent|agent-controller|workflow|scorer|processor`, `targetId`) o una función `task({input, mastra, groundTruth, metadata, signal})`; `scorers`; hooks (`beforeAll`, `beforeEach`, `afterEach`, `afterAll`); `version` (fija la versión del dataset), `maxConcurrency` (5 por defecto), `maxRetries`, `itemTimeout`, `agentVersion`, `agentModel`, `grouping`, `provenance` y `persistence`.
2. Modo duradero (`durable: true`), como workflow por eventos con un paso por item.
3. Modo "ingesta" (`createExperiment` con `targetType: null` + `submitExperimentResult`) (`dataset.ts:736`, `1026-1148`). El llamador ejecuta el item por su cuenta y envía `output`, `traceId` y `scores` inline. La clave natural es `(experimentId, itemId, attempt)`, de modo que los reintentos convergen en una fila (`ExperimentResult.attempt`, `types.ts:3196+`). Los scores se guardan con id determinista `expscore:{experimentId}:{itemId}:{attempt}:{scorerId}` (`scorer.ts:307-313`).

**Ejecución de un item** (`experiment/executor.ts:280-440`): para agentes llama a `agent.generate(input, { scorers: {}, returnScorerData: true, tracingOptions, ... })`. Antes asigna un `traceId` aleatorio y lo inyecta en `tracingOptions`, junto con `metadata.experimentId` (y `agentModel`) (`executor.ts:356-366`). Así toda la traza del item queda etiquetada con el experimento. Después `runScorersForItem` ejecuta cada scorer con `scoreSource: 'experiment'`, `groundTruth` y `expectedTrajectory` del item y un `targetCorrelationContext` con `experimentId` (`scorer.ts:316-380`, `520-545`). Cada scorer se aísla con `Promise.allSettled`. Por último se guarda el resultado con `addExperimentResult` (`index.ts:675-700`). Un fallo al guardar no aborta la ejecución: se contabiliza en `persistenceFailures`.

**Comparar dos experimentos.** `compareExperiments(mastra, {experimentIdA, experimentIdB, thresholds})` (`analytics/compare.ts:52-200`):

- Carga ambos experimentos, sus resultados y sus scores legacy por `runId`.
- Avisa si difieren las versiones del dataset (`versionMismatch`) o si no hay items comunes.
- Promedia los intentos por item, calcula por scorer `ScorerStats` (`avgScore`, `passRate` con umbral 0.5, `errorRate`; `analytics/types.ts:15-30`), el `delta = B.avg − A.avg` y `regressed` según el umbral y la dirección (`higher-is-better` por defecto).
- Devuelve además `hasRegression` y las puntuaciones por item (`ItemComparison`).
- `DatasetsManager.compareExperiments({experimentIds, baselineId})` compara N contra una línea base mediante pares (`manager.ts:296-345`).

### 4.7 ¿Qué liga una versión de prompt con los resultados?

Hay versiones, pero solo de entidades guardadas en base de datos, no de prompts en código.

- **En spans y señales:** `CorrelationContext` tiene `entityVersionId` (más `parentEntityVersionId` y `rootEntityVersionId`) (`core.ts:61-69`). `openAgentRunSpan` lo rellena con `agent.toRawConfig()?.resolvedVersionId` solo si existe (`packages/core/src/agent/run-span.ts:41-58`). Ese id solo existe para agentes con versión (agentes del editor, `getAgent(id, {versionId})`); para un agente definido solo en código no hay `resolvedVersionId` (inferido: no hallé ningún sitio donde se genere para código). Los filtros de feedback, score, traza y span aceptan `entityVersionId` (`shared.ts:383-408`, `inmemory.ts:878-1086`).
- **En experimentos:** `Experiment.agentVersion` (`types.ts:3183`). Al ejecutar, `resolveTarget` pide `mastra.getAgentById(targetId, { versionId: agentVersion })` y aplica la configuración versionada (`datasets/experiment/resolve-target.ts:17-45`). `dataset.listExperiments({ agentVersion })` filtra por ella y su comentario la describe como "baseline vs variant read patterns" (`dataset.ts:537-547`). También hay `agentModel` (se registra en `metadata.agentModel`).
- **Agrupación explícita:** `ExperimentGrouping` con `experimentSetId`, `comparisonId`, `variantId` (`baseline`/`candidate`) y `trialIndex`. El comentario de tipo usa literalmente el ejemplo `comparisonId: 'prompt-v1-vs-v2'` (`types.ts:3101-3135`). Son etiquetas del llamador sin unicidad forzada; `listExperiments` filtra por ellas (`dataset.ts:544-575`). La comparación no las usa: hay que pasar los ids a mano.
- **`provenance`:** `{source, sourceId, sourceVersion}` para guardar, por ejemplo, un SHA de commit o un digest de configuración (`types.ts:3082-3092`). Son afirmaciones del llamador, sin verificar.
- **Scorers y datasets:** `scorerVersion` en cada score, `scorerVersions` fijadas por experimento y `datasetVersion` fijada (`types.ts:3167-3172`, `3150`).

No encontré un campo "versión de prompt" independiente de agente/configuración guardada. Para un prompt definido en código habría que ponerlo en `provenance.sourceVersion`, en `metadata` o en `variantId` (inferido).

### 4.8 Qué mapea a nuestro caso

Contexto: una llamada LLM por traza, con muchas sugerencias; cada una se acepta o rechaza por separado, quizá minutos después; luego se evalúan cambios de prompt sobre esos casos.

**Mapea bien (copiar casi tal cual):**

- **Registro de feedback como evento independiente** con `feedbackId` propio, `traceId`/`spanId`, `feedbackType`, `value`, `sourceId`, `metadata`, y sin unicidad por span (4.1). Encaja con "minutos después" y con varias decisiones por llamada.
- **Dos modos de escritura:** crear con `onConflict: 'ignore'` y reemplazar con identidad conservada, para que cambiar de opinión no duplique (`base.ts:916-951`).
- **`value` numérico** (1/0) para poder agregar con `avg` y `count` por tipo, fuente o versión.
- **Evaluación sobre grabados:** el patrón `resolveTraceAndSpan` → `buildScorerRun` → `scorer.run` (4.4). Para nosotros, el "scorer" puede ser un código que compara la sugerencia nueva con la decisión humana guardada.
- **Dataset con versiones y `externalId` estable** (4.6) y **modo ingesta**: nuestro "experimento" es ejecutar el prompt B sobre casos viejos fuera del framework y enviar `output`, `traceId` y scores con clave `(experimentId, itemId, attempt)`.
- **`variantId` / `comparisonId` / `provenance.sourceVersion`** como etiquetas simples para "prompt A frente a B", más la fusión de intentos por item en `compare.ts`.
- **Etiquetar las trazas de la evaluación con `experimentId`** para no mezclarlas con las de producción (`executor.ts:356-366`).

**Mapea con adaptación:**

- **Granularidad por sugerencia.** El modelo solo llega al span; hay que codificar el índice y el id en `sourceId`/`metadata` o crear un registro propio por sugerencia. Con SQLite propio, una tabla `suggestion_decision(suggestion_id, trace_id, span_id, prompt_version, decision, decided_at)` es más directa que `metadata` (inferido).
- **Consultar por sugerencia.** Falta filtro por `sourceId`/`metadata` en feedback; habría que añadirlo.
- **Item de dataset desde una traza.** La lógica vive en la UI y toma la salida del span raíz como `groundTruth`. Para nosotros el `groundTruth` serían las decisiones humanas, no la salida del modelo. Hay que construirlo a partir del feedback.
- **Versión de prompt.** Mastra no la resuelve para prompts en código. Habría que fijar un identificador (hash del prompt) en el span, en `entityVersionId` o en una columna propia.
- **Comparación.** `compareExperiments` promedia puntuaciones por item y scorer. Para aceptación/rechazo conviene una métrica propia (coincidencia con la decisión humana, precisión por tipo de regla) en lugar de `passRate` con umbral 0.5.

**Innecesario para el MVP:**

- Bus de eventos con múltiples exportadores, PostHog/Datadog, plataforma (`exporters/*`).
- Tenencia multi-organización (`organizationId`, `projectId`, `resourceId`).
- Analítica OLAP (`getFeedbackBreakdown`, `TimeSeries`, `Percentiles`) y modo delta/polling.
- `reviewStatus` del feedback y el flujo de revisión de resultados (`needs-review/reviewed`), pensados para revisores externos.
- Scorers prediseñados LLM, scorers guardados y versionados, muestreo en vivo y `filter`. Sirven si evaluamos con un LLM juez; al principio basta código.
- Workflow duradero, `toolMocks`, trayectorias, hooks de ciclo de vida.
- La doble escritura legacy/nuevo: es deuda de migración de Mastra, no un diseño a copiar.

### Dudas abiertas

- No leí las implementaciones SQL de `stores/pg/.../v-next` ni `stores/clickhouse/.../v-next`; solo el DDL de DuckDB. No sé si todos aplican la misma semántica de `replaceFeedback`.
- No verifiqué que un `feedbackId` determinista del estilo `${spanId}:${suggestionId}` funcione con `replaceFeedback`; es una extrapolación de `base.ts:916-951`.
- No encontré dónde se asigna `resolvedVersionId` para agentes del editor (solo dónde se consume); deduzco que los agentes en código no lo tienen.
- No hallé una función de servidor que cree un item de dataset desde una traza; puede existir en `packages/platform` o en el editor, que no revisé.
- No confirmé qué lee exactamente Studio para pintar el feedback ni cómo cruza feedback con experimentos vía `sourceId`. El esquema dice "e.g. experiment result ID" (`_internal-core/.../feedback.ts`, campo `sourceId`), pero no vi el uso.
- No abrí `packages/platform` ni `packages/editor` más allá de coincidencias de grep.
- No ejecuté nada (el clon es de solo lectura); no hay pruebas de comportamiento, solo lectura de código.


