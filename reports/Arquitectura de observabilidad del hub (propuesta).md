# Arquitectura de observabilidad del hub (propuesta)

**El plan en una frase:** registrar en un archivo DuckDB propio cada petición al modelo, cada paso que lo alimenta, cada sugerencia y cada decisión del autor, y consultarlo desde tres pantallas del hub y un MCP para agentes, para saber cuánto cuesta cada análisis y si los prompts aciertan.

Este documento reúne todo el plan, de principio a fin. Sustituye a las versiones anteriores, que habían crecido por añadidos. Solo el paso 1 tiene especificación (`odd/tasks/observability-capture.md`); nada está implementado ni autorizado para implementar.

Fuentes: el estudio de Mastra (`reports/Observabilidad de Mastra por dentro.md` y `reports/Cómo se consumen los datos de observabilidad en Mastra.md`), la lectura de Pi y OpenWorkflow instalados en el hub, dos pruebas de DuckDB y las medidas sobre las bases reales del hub, todo del 18 de diciembre de 2026.

## Qué se pidió

| # | Petición del usuario | Paso que la atiende |
|---|---|---|
| P1 | Cada sugerencia registrada con el texto que la produjo y la decisión del autor, para evaluar cambios de prompt sobre esos casos | 1 y 3 |
| P2 | «tokens por llamada y coste, yo sí lo he pedido» | 1 |
| P3 | «parte de spans y lo que tiene Mastra, pues es una de las razones por las que se investiga» | 1 |
| P4 | «análisis multidimensional»: cruzar varios factores y sacar patrones | 1 y 2 |
| P5 | DuckDB para la observabilidad; «no me gusta mucho la idea de meterlo todo en la base de SQLite» | 1 |
| P6 | Plantear «arquitectura de software, patrones de diseño, escalamiento, despliegue, costos» antes de construir | Este documento |
| P7 | Para usuarios, «un mini dashboard en el hub, así como se tiene el de workflows»; para agentes, «un MCP o una CLI» | 2 |
| P8 | Registrar la entrada y la salida de cada paso, también de los que no usan modelo, porque «ese output es justamente lo que recibe los modelos» | 1 |

## El plan de un vistazo

| Paso | Qué se construye | Qué permite al terminar | Qué se despliega | Estado |
|---|---|---|---|---|
| 1. Captura | El backend escribe en DuckDB, mientras trabaja, cada petición al modelo, cada paso sin modelo, cada sugerencia con su caso y cada decisión del autor | Saber el coste y los tokens exactos de cada análisis desde ese día, y cruzarlos con lo que el autor aceptó | Solo el servidor | Especificado |
| 2. Consulta | Rutas de la API, pantallas Metrics, Explore y detalle de análisis, y un MCP para agentes | Verlo en el hub y que un agente lo consulte | Servidor y hub | Diseñado en maquetas |
| 3. Evaluación de prompts | Volver a ejecutar casos guardados con otro prompt y comparar | Saber si un cambio de prompt mejora antes de publicarlo | Por definir | Solo la idea; se diseña con datos reales |

El orden pone primero lo que no se puede recuperar: cada día sin el paso 1 se pierden los tokens, el coste, los tiempos y el caso de las sugerencias de ese día. Los 36 análisis ya hechos no tendrán nunca esos datos.

Cada paso sirve por sí solo. El 2 necesita el 1; el 3 necesita los dos.

## Arquitectura

```mermaid
flowchart LR
  subgraph Backend["Backend (utilityProcess)"]
    WF["Flujos de análisis,<br/>perfil y feedback"]
    LLM["LlmPort → adaptador Pi"]
    REC["Puerto de registro<br/>(nuevo)"]
    PROJ["Carga única<br/>del historial"]
    API["API v1: rutas de consulta"]
    SQL[("SQLite<br/>stylistic.db")]
    DUCK[("DuckDB<br/>observability.duckdb")]
  end
  UI["Pantallas del hub"]
  MCP["Agentes (MCP)"]

  WF -->|"structuredCall + contexto"| LLM
  LLM -->|"una fila por petición real"| REC
  WF -->|"pasos sin modelo, sugerencias<br/>y decisiones"| REC
  REC --> DUCK
  WF --> SQL
  SQL --> PROJ
  PROJ -->|"una vez, por id"| DUCK
  API --> DUCK
  UI -->|"por el proceso principal"| API
  MCP --> API
```

Tres ideas sostienen el diseño:

- **SQLite sigue siendo la fuente de verdad del producto.** El archivo de DuckDB se puede borrar sin romper nada: se pierden el historial de costes y el caso de las sugerencias; las sugerencias y decisiones se vuelven a cargar desde SQLite.
- **El registro nunca tumba un análisis.** Si DuckDB no abre o una escritura falla, el backend lo anota una vez y sigue sin registrar.
- **Solo el backend abre el archivo.** DuckDB rechaza un segundo proceso (medido), así que las pantallas y los agentes pasan por la API, como el resto del hub.

## Paso 1: captura

Especificación completa en `odd/tasks/observability-capture.md`. En resumen:

- **Dónde se captura.** Toda llamada al modelo pasa por `LlmPort.structuredCall`. El adaptador de Pi recibe en cada respuesta el uso de tokens, el coste, el modelo, el id de respuesta y el motivo de parada, y hoy los descarta. Se registra ahí, por petición real: cuando el nivel rápido falla y la llamada se reenvía (`src/backend/adapters/pi/pi-llm/pi-llm.ts:55`), son dos filas.
- **Pasos sin modelo.** Cargar el perfil, la revisión estática y guardar dejan una fila con su entrada y su salida cada vez que se ejecutan de verdad. Un paso que OpenWorkflow responde desde su resultado guardado no deja fila.
- **Contexto.** El flujo añade a cada llamada el análisis, el fragmento, la parte y el documento, como argumento. Es lo que hacen Mastra y Pi.
- **Una tabla, `span`.** Lleva las columnas para agrupar (paso, modelo, documento, versión de prompt, nivel rápido), las medidas (tokens de entrada, salida, caché leída, caché escrita y razonamiento; coste; inicio, fin y primer token) y el contenido completo (texto del sistema, entrada y salida).
- **Versión de prompt.** Un hash del texto fijo de la petición: el sistema, el esquema de respuesta y el prompt construido para una parte vacía con los mismos ajustes. Cambiar qué normas están activas cuenta como otra versión.
- **Sugerencias y decisiones.** El backend las escribe en SQLite, como hoy, y a la vez en DuckDB: las sugerencias al guardar cada parte, con su caso (error, mejora, variante), y la decisión del autor al registrarse. SQLite y la API v1 no cambian; el caso solo va a DuckDB. Hoy el caso se borra justo tras la respuesta del modelo (`src/backend/analysis/normalize/normalize.helpers.ts:14`); hay que conservarlo hasta el guardado.
- **Historial.** Una carga única trae de SQLite las sugerencias y decisiones que ya existen (639 y 420 hoy), sin caso.
- **Escritura.** Cada fila se escribe al terminar su petición o su paso. El archivo se abre la primera vez que hay algo que escribir, no al arrancar.

## Paso 2: consulta

Maquetas en el lienzo de diseño «Hub: pantalla de métricas» (https://claude.ai/artifact/1TFNV5voTPWbbS2UDueXfh). De Mastra se tomaron las funciones, no la interfaz; las pantallas usan Fluent UI v9.

- **Rutas.** Tres operaciones sobre DuckDB (total, desglose por dimensión y serie en el tiempo), tres listas con filtros (análisis, llamadas al modelo y sugerencias) y el detalle de un análisis con sus pasos.
- **Metrics.** Tokens y coste por día, y un desglose por paso, modelo, documento, versión de prompt y caso, con el cambio frente al periodo anterior y orden por columna. Periodos: 7 días, 30 días, todo y uno propio.
- **Explore.** Una lista que se ve por análisis, por llamada al modelo o por sugerencia, con filtros de campos fijos y operador, búsqueda en el contenido y una vista previa del texto recibido.
- **Detalle de un análisis.** Sus pasos en el tiempo y, en cada uno, sus datos, su entrada, su salida y las sugerencias que produjo con la decisión del autor.
- **Agentes.** Un MCP sobre las mismas rutas. El agente guarda la dirección y el token en su archivo de configuración, que queda fuera de git (propuesta del usuario, 2026-12-18). El hub ya sabe dar tokens limitados a un grupo de rutas (`src/backend/adapters/http/module-tokens/module-tokens.ts`), así que el del agente puede alcanzar solo las de consulta. La CLI se descarta: necesitaba el mismo token y no añadía nada.

El criterio del recorte: se queda lo que ayuda a llegar a un caso y leerlo; se descarta lo que supone mucho tráfico o un equipo.

## Paso 3: evaluación de prompts

Es la petición P1 y la menos definida. La idea: elegir casos guardados (una parte, su perfil y sus hallazgos tal como estaban), volver a ejecutar la corrección con otra versión del prompt y comparar el resultado con el original y con lo que el autor decidió. La decisión del autor hace de etiqueta, así que no hace falta un modelo que juzgue.

El paso 1 ya guarda todo lo que esto necesita. Cada evaluación gasta tokens, y la tabla de costes permite estimar cuánto antes de lanzarla. Se diseña cuando haya datos reales de los pasos anteriores.

## Patrones y de dónde sale cada uno

| Patrón | Dónde se vio | Uso en el hub |
|---|---|---|
| Puertos y adaptadores | Arquitectura actual del hub | Puerto de registro con adaptador DuckDB |
| Contexto pasado como argumento | Mastra y Pi | Análisis, fragmento y parte en cada `structuredCall` |
| Objeto nulo | `NoOpSpan` de Mastra, `NOOP_TELEMETRY_CONTEXT` de Pi | Registro que no hace nada cuando DuckDB no abre o en tests |
| Tabla de hechos con dimensiones repetidas | Tablas de eventos de Mastra en DuckDB | Las tablas del paso 1 |
| Modelo de lectura derivado | El hub ya lee su propio modelo, no las tablas de OpenWorkflow | Las tablas de sugerencias y decisiones en DuckDB |
| Una capa de consulta con varias caras | Mastra: pantallas, MCP y CLI sobre las mismas rutas | Pantallas y MCP sobre la API v1 |

## Medidas

**Uso real** (bases del hub, solo lectura): 36 análisis entre el 16 de octubre y el 18 de diciembre, unos 18 al mes. Sugerencias por análisis: mínimo 4, mediana 17, percentil 90 de 39, máximo 62.

**El volumen no es lineal con el tamaño del texto.** Lo que OpenWorkflow guarda hoy por análisis va de 4 KB a 164 KB, con mediana de 49 KB.

**OpenWorkflow ya guarda la salida de cada paso** en `workflows.db` (3,8 MB), un archivo aparte de `stylistic.db` (0,5 MB). No guarda la entrada de los pasos ni el prompt, y las mismas sugerencias aparecen cuatro veces.

**Tamaño en DuckDB con entrada y salida de cada paso** (prueba con texto sintético y los tamaños reales por paso):

| Análisis | Al ritmo actual | Texto bruto | Archivo | Búsqueda en todo el contenido |
|---|---|---|---|---|
| 36 | 2 meses | 4,4 MB | 1,5 MB | 7 ms |
| 1 000 | 4,6 años | 123 MB | 26 MB | 0,13 s |
| 10 000 | 46 años | 1 224 MB | 391 MB | 1,4 s |

Los totales y desgloses tardan entre 3 y 11 ms en los tres tamaños; abrir un análisis, menos de 30 ms.

**Otras medidas:**

| Qué se midió | Resultado |
|---|---|
| Instalación de `@duckdb/node-api` 2.0.1 sin scripts | Funciona: llegan `duckdb.node` y `duckdb.dll` precompilados |
| Carga en un `utilityProcess` de Electron 44.7.2 | Funciona |
| Tamaño instalado | 63 MB; comprimido, 19,3 MB |
| DuckDB frente a SQLite guardando el prompt completo | 16,0 MB frente a 68,3 MB |
| Segundo proceso con el archivo abierto | Rechazado, en lectura y en escritura |
| Guardar el prompt fijo una sola vez | 23 MB frente a 26 MB con 1 000 análisis: no compensa una tabla aparte |
| Memoria | Abrir DuckDB suma unos 28 MB; en uso, de 100 a 125 MB; pico de 327 MB al buscar en 10 000 análisis |
| Escribir un análisis | Unos 3 ms |
| Tiempo al primer token | Se puede medir: el adaptador ya sigue los eventos (`pi-llm.ts:43`) |

## Despliegue

- **Dependencia del servidor.** `@duckdb/node-api` se suma a las dependencias y a los externos del bundle (`scripts/build-config/vite-server`). El job `release-server` corre en `windows-latest` e instala el binario de Windows x64.
- **Tamaño.** El componente del servidor pasa de 189 MB a unos 252 MB sin comprimir, y cada actualización descarga unos 19 MB más. `pack-component.ts` calcula el tope de tamaño solo.
- **Backend integrado.** El módulo nativo debe quedar fuera del asar, como `sherpa-onnx-node` en `electron-builder.yml`.
- **Canales.** Beta desde `dev` y estable desde `main` por un PR de `release/*`. El paso 1 solo necesita una versión del servidor; el 2 necesita además una del hub.
- **Retroceso.** El hub puede volver a un servidor anterior. Ese servidor ignora el archivo, o no lo abre y sigue sin registrar.
- **Prueba antes de publicar.** Un hub lanzado con `--server out/server` y un análisis real.

## Costos

| Costo | Cuánto |
|---|---|
| Disco por versión del servidor | +63 MB; el hub conserva la actual y la anterior, así que +126 MB |
| Descarga por actualización del servidor | +19 MB aproximadamente |
| Datos | Unos 26 KB por análisis; 26 MB cada 1 000 |
| Memoria del backend | Unos 28 MB al abrir; hasta 125 MB en uso normal |
| Tokens | Ninguno por registrar. El paso 3 sí gasta, y se puede estimar antes |
| Privacidad | El texto ya está en disco en `workflows.db`; el archivo nuevo lo repite. Nunca sale de la máquina ni entra en el paquete de diagnóstico |
| Mantenimiento | Un puerto, un adaptador, un esquema propio, rutas de consulta, tres pantallas y un MCP |

## Decisiones tomadas

Todas del usuario, el 18 de diciembre de 2026:

- DuckDB en un archivo propio, separado de la base operativa.
- El archivo vive en `userData`, junto a `stylistic.db`.
- Sin plazo de retención: el texto y los números se conservan siempre.
- Se guarda el contenido: lo que recibió y devolvió el modelo.
- Cada paso guarda su entrada y su salida, también los que no llaman al modelo.
- Se acepta perder lo que no se haya escrito si el backend muere.
- Un panel en el hub para usuarios y un MCP para agentes, con el token en un archivo fuera de git.
- El backend escribe en SQLite y en DuckDB a la vez; la copia desde SQLite solo carga el historial.
- El alcance de las pantallas, tras contrastarlo con Mastra.
- El tiempo al primer token se guarda y se muestra solo en el detalle de la llamada (aceptado con un «puede ser»).

## Fuera del plan

| Pieza | Motivo |
|---|---|
| Telemetría de Pi y OpenTelemetry en OpenWorkflow | No aportan ningún dato que el hub no tenga ya |
| Exportadores a terceros, muestreo, redacción de campos | Todo es local y el volumen no lo pide |
| Acumular filas en memoria y volcarlas por lotes | Escribir un análisis tarda unos 3 ms |
| Tabla aparte para los textos de prompt | Ahorra 3 MB de 26 |
| Límites de memoria y de hilos de DuckDB | El consumo medido no los pide |
| Percentiles de latencia, gráfico de fallos, histograma con arrastre, clic en las barras | Suponen un tráfico que el hub no tiene |
| Columnas configurables, vistas guardadas, dashboards a medida, alertas | Suponen varios usuarios |
| Comentarios con estado de revisión | La opinión del autor ya entra al aceptar o rechazar |
| Descarga en JSON desde la pantalla | La cubre el MCP |
| Una CLI para agentes | Necesita el mismo token que el MCP y no añade nada |
| Guardar las sugerencias que el hub no pudo colocar | Nadie lo pidió; hoy solo se guarda cuántas fueron |
| Evaluadores con un modelo como juez | La decisión del autor ya es la etiqueta |
| Detectar decisiones hechas con el control de cambios de Word | El usuario lo dejó fuera por ahora |

## Decisiones abiertas

- **Qué pasos sin modelo se registran.** Se empieza con los tres que alimentan al modelo y se revisa con datos reales.

## Sin verificar

- Que DuckDB cargue desde el backend integrado, fuera del asar.
- El comportamiento en Windows arm64.
- Que un DuckDB más viejo falle de forma limpia al abrir un archivo más nuevo.
- Cuánto comprime la prosa real; las pruebas usaron texto sintético.
- La memoria dentro del backend en Electron; se midió en Node 24.
- El tiempo al primer token en una llamada real; está comprobado en el código.
- Las pantallas se revisaron con un renderizador propio, no dentro del hub.
- Que un cliente MCP acepte el certificado local de la API: lo firma una autoridad propia del hub, y el propio Electron no pudo validarla (`docs/health-check-tls.md`).
- Cuánto código toca conservar el caso hasta el guardado.
- El tamaño de los pasos 2 y 3; solo el paso 1 tiene una previsión, de unas 900 líneas.
