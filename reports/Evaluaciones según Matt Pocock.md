# Evaluaciones de aplicaciones con LLM según Matt Pocock

Alcance: qué enseña Matt Pocock sobre evaluar agentes y aplicaciones con LLM, y qué usa o recomienda ahora que Evalite está archivado. Solo fuentes primarias: su sitio (aihero.dev), sus repositorios de GitHub y la documentación de Evalite. Consultado el 2026-12-19. Se leyeron las 115 páginas de primer nivel del sitemap de aihero.dev (versión Markdown de cada una) y se buscaron las menciones de "eval", "evaluat", "judge" y "thumbs"; solo nueve páginas mencionan evals y cuatro tratan el tema de fondo. No se recoge ninguna recomendación para otra aplicación: solo lo que él enseña. Lo que es interpretación propia va marcado como tal.

## Resumen

1. **Evalite está archivado y deprecado.** El repositorio tiene `archived: true`, el último push es del 2026-11-09 y su README dice que no se mantiene. Sustituto recomendado: Langfuse. https://github.com/mattpocock/evalite
2. **Motivo declarado**: "My work has changed focus. I used to teach developers how to build AI-powered applications, and Evalite was part of that [...] I now focus on creating AI-powered developers." https://github.com/mattpocock/evalite
3. **Tres tipos de evals**: deterministas (pasa/falla), LLM como juez y evaluación humana. Los deterministas son los más útiles y rápidos; el LLM juez es "more like a smoke test than a real test (personal opinion)"; lo humano es la única opción al principio y es caro. https://www.aihero.dev/three-types-of-evals y https://www.aihero.dev/what-are-evals
4. **Los mejores datos de evaluación salen de los usuarios**: un voto negativo con su prompt se convierte en un caso nuevo del conjunto de evals (el "data flywheel"). https://www.aihero.dev/what-are-evals
5. **Variación entre ejecuciones**: Evalite ofrece `trialCount` ("Number of times to run each test case [...] Useful for measuring variance in non-deterministic evaluations"). No hay guía suya sobre cuántas repeticiones usar ni cómo leer las diferencias. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/configuration.mdx
6. **Comparar prompts**: `evalite.each()` ejecuta varias variantes (modelos, prompts, parámetros) sobre el mismo conjunto de datos. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/variant-comparison.mdx
7. **Flujo**: definir criterios de éxito medibles, escribir evals básicos, y mejorar el sistema empezando por lo simple. https://www.aihero.dev/the-ai-engineer-mindset y https://www.aihero.dev/how-to-improve-your-llm-powered-app
8. **Sobre salidas sin etiqueta y sobre cuándo dos salidas son "la misma"** no se encontró nada suyo (ver "No encontrado").

---

## 1. Salidas sin etiqueta (el prompt nuevo produce sugerencias que nadie juzgó)

No hay una enseñanza suya específica sobre este caso (ver "No encontrado"). Lo más cercano:

- Para criterios que no se pueden comprobar con código, ofrece LLM como juez y evaluación humana. Sobre el juez: "Failing a LLM-as-a-judge evaluator is often a good indicator that a human should take a look. So, it's more like a smoke test than a real test (personal opinion)." https://www.aihero.dev/three-types-of-evals
- Sobre la evaluación humana: "Some evals can only be usefully evaluated by humans. These involve long-form text generation and certain types of factuality." https://www.aihero.dev/three-types-of-evals
- Los scorers de Evalite que usan referencia reciben `expected` del conjunto de datos; el ejemplo de factualidad compara la salida con una respuesta experta (`expected`). https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/scorers.mdx
- En su guía de scorers, `expected` es opcional en `data` (los ejemplos tienen entradas `{ input: "Hello" }` sin `expected`). https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/scorers.mdx

Interpretación (mía): la documentación no dice cómo puntuar una salida sin referencia más allá de recurrir a un juez LLM o a una persona.

## 2. Variación entre ejecuciones del modelo

- Punto de partida: "In AI systems, no change is small. [...] Whether the butterfly 'flaps' or 'Flaps' its wings may change the output." https://www.aihero.dev/what-are-evals
- Evalite incluye la opción `trialCount`: ejecuta cada caso varias veces, por defecto 1, y se puede fijar globalmente o por eval. Ejemplo de la documentación: `trialCount: 3` global y `trialCount: 5` en un eval con tarea no determinista. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/configuration.mdx
- Descripción literal: "Run each test case multiple times to measure variance in non-deterministic evaluations." https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/configuration.mdx
- En su visión general de evals: "Instead of a pass/fail, they need to be represented by a _score_. Each time you change your app, you need to know if it made the system 5% better, or 50% worse." https://www.aihero.dev/what-are-evals
- Sobre la volatilidad de la calidad durante la experimentación: "Your app's quality will swing wildly as you experiment. Some changes will make things better, others worse." https://www.aihero.dev/the-ai-engineer-mindset
- Evalite v1 incluye el scorer `noiseSensitivity` ("tests prompt robustness by adding noise and checking consistency"). https://www.aihero.dev/evalite-v1-preview. El README de migración indica que no tiene equivalente en Langfuse. https://github.com/mattpocock/evalite

Cuántas repeticiones usar y cómo interpretar las diferencias: no figura en lo leído (ver "No encontrado").

## 3. Cuándo dos salidas cuentan como "la misma" entre ejecuciones

No hay enseñanza suya sobre igualdad entre ejecuciones (ver "No encontrado"). Lo relacionado que sí dice:

- `levenshtein` es un scorer determinista para texto: "particularly useful for SQL generation or code output where minor formatting differences shouldn't fail the eval". https://www.aihero.dev/evalite-v1-preview
- `exactMatch`, `contains` y `levenshtein` son los tres scorers de cadenas de Evalite v1. https://www.aihero.dev/evalite-v1-preview
- `answerSimilarity` "compares semantic similarity between output and expected answer" (usa un LLM como juez). https://www.aihero.dev/evalite-v1-preview
- Ejemplo suyo de lo difícil que es comparar con código una salida correcta pero redactada distinto: el comentario "Technically correct, but a nightmare for non-LLM scorers to evaluate." en la guía de scorers. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/scorers.mdx

## 4. Conjuntos de datos a partir de trazas de producción o de feedback real

- "The best data for your evals comes from your users." https://www.aihero.dev/what-are-evals
- "It's crucial to build in observability and feedback systems into your application. [...] Simple feedback buttons, like upvotes and downvotes, can give you extremely valuable insights." https://www.aihero.dev/what-are-evals
- Representatividad: "You need to make sure that your evals are representative of the data your system will see in production." https://www.aihero.dev/what-are-evals
- El ciclo que describe (basado en el "AI Native Flywheel" de Vercel, que él cita con enlace): el usuario pide algo, la app responde mal, el usuario vota negativo y comenta, "You take the prompt [...] and create a new eval for it. You add it to your eval suite", se mejora el sistema hasta pasar la eval y se redespliega. https://www.aihero.dev/what-are-evals
- Cita de otro: Vercel, "Eval-driven development: build better AI faster", sección "The AI-Native Flywheel". Fuente que él enlaza (no investigada aquí): https://vercel.com/blog/eval-driven-development-build-better-ai-faster#the-ai-native-flywheel
- "Start with simple feedback mechanisms like thumbs up/down buttons, then gradually build more sophisticated data collection as you learn what metrics matter most." https://www.aihero.dev/the-ai-engineer-mindset
- "Every user interaction is a data point you can use to improve your app" (mejorar prompts, afinar modelos, medir tasas de éxito, detectar casos límite). https://www.aihero.dev/the-ai-engineer-mindset
- Anécdota que presenta como oída ("I've heard that"): una gran plataforma de generación de código tiene un canal de Slack que avisa de cada voto negativo para investigarlo. https://www.aihero.dev/the-ai-engineer-mindset
- "The first version of your app won't be great - you simply don't have enough data yet." https://www.aihero.dev/the-ai-engineer-mindset
- Evalite capturaba trazas (llamadas intermedias) para verlas en su interfaz local. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/what-is-evalite.mdx. No hay en lo leído un procedimiento suyo para convertir trazas de producción en casos de prueba más allá del ciclo anterior.

## 5. Scorers: código determinista, LLM como juez, revisión humana

Fuente principal: https://www.aihero.dev/three-types-of-evals y https://www.aihero.dev/what-are-evals.

- **Deterministas.** "Deterministic evals are evals that return a pass/fail result. They seek to extract determinism from a probabilistic system." Los llama el tipo "most useful" citando a Ian Webster (charla enlazada: https://www.youtube.com/watch?v=OrtBEBLMXdM); deben ser rápidos y orientados a desarrolladores. Ejemplo citado: un bot cuyos mensajes deben empezar en minúscula. https://www.aihero.dev/three-types-of-evals
- Límite de los deterministas: "They're simple to write, but only cover a subset of what you want to evaluate." Ejemplo suyo: longitud mínima y máxima de un artículo. https://www.aihero.dev/what-are-evals
- **Humana.** "You can use human evaluation to check whether your system is performing correctly. This is often your only choice early on, when you don't have a lot of data." Es "expensive, and time consuming - but all AI systems will rely on human input to some extent." https://www.aihero.dev/what-are-evals. Además: "Human oversight is needed for any type of LLM app." https://www.aihero.dev/three-types-of-evals
- **LLM como juez.** Se usa para métricas cualitativas (factualidad, estilo de escritura, fidelidad al prompt). Coste: "Running LLMs is expensive, so you need to think carefully about what cadence you run them at." Estrategia habitual que menciona: un grupo pequeño para pruebas locales y uno grande ejecutado a diario. https://www.aihero.dev/what-are-evals
- Cómo depurar un juez: los metadatos del scorer incluyen la justificación del juez; en la documentación, el scorer `Factuality` de autoevals devuelve una `rationale`. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/scorers.mdx
- Nota de diseño de un juez en su código de ejemplo: la salida del juez es una letra de A a E que él transforma en una puntuación fija (A 0.4, B 0.6, C 1, D 0, E 1); el comentario junto al mapa dice "LLM's are well documented at being poor at generating" (la frase está incompleta en el original). https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/guides/scorers.mdx
- Biblioteca de plantillas de jueces que cita: autoevals de Braintrust. https://github.com/braintrustdata/autoevals (citada en https://www.aihero.dev/three-types-of-evals)
- Evalite v1 trae 10 scorers: 3 de cadenas (deterministas), 5 de RAG con LLM juez (`faithfulness`, `answerSimilarity`, `answerCorrectness`, `answerRelevancy`, `contextRecall`) y 2 avanzados (`toolCallAccuracy`, `noiseSensitivity`). https://www.aihero.dev/evalite-v1-preview
- Cada scorer devuelve un valor entre 0 y 1; Evalite los agrega en una puntuación global. https://www.aihero.dev/evalite-v1-preview

## 6. Su flujo de trabajo: cómo empezar, qué construir primero, qué no construir pronto

- **Primero, criterios de éxito.** "The first step in managing this probabilistic nature is defining what success looks like for your app." Deben ser "specific and measurable"; ejemplo suyo: "92% agreement with human expert sentiment labels". "Without clear, measurable success criteria, you'll never know if your changes are making things better or worse." https://www.aihero.dev/the-ai-engineer-mindset. Remite a la guía de Anthropic: https://docs.anthropic.com/en/docs/build-with-claude/define-success
- **Orden.** "Once you clearly understand your success criteria, have picked your model, and written some basic evals, it's time to start improving your system." https://www.aihero.dev/how-to-improve-your-llm-powered-app
- **Evals sobre el propio sistema.** "The only way a model can truly be evaluated is by testing it in the context of your application." https://www.aihero.dev/how-to-choose-an-llm
- **Empezar con lo local y barato.** Describe a Evalite como "a good choice if you're just starting out" y lo contrapone a plataformas en la nube con límites de tasa. https://www.aihero.dev/what-are-evals
- **Forma de una eval:** datos (`data`), una tarea (`task`) y scorers (`scorers`); "These are the core elements of an eval." La API se inspira en Braintrust. https://github.com/mattpocock/evalite/blob/main/apps/evalite-docs/src/content/docs/what-is-evalite.mdx
- **Evitar la revisión manual como único método.** "You make a change, try a few favourite prompts and see if it 'feels' better. But this is a dangerous way to work." https://www.aihero.dev/what-are-evals
- **Qué no construir pronto (sobre el sistema, no sobre las evals).** "Try the Simple Thing First": empezar arriba de su "Staircase Of Complexity Hell" (zero-shot, few-shot, chain of thought, temperatura, workflows, evaluators, agentic loops, routers, fine-tuning) y bajar "only when you've exhausted all the simpler options". https://www.aihero.dev/how-to-improve-your-llm-powered-app. Cierre del artículo: "Each new AI development needs to earn its place in your system." https://www.aihero.dev/how-to-improve-your-llm-powered-app
- **Mejorar el bucle de feedback es la mitad del trabajo:** "Improving your feedback loop (evals)" y "Improving the performance of the system itself". https://www.aihero.dev/how-to-improve-your-llm-powered-app
- **Evaluar con cadencia distinta según el coste:** conjunto pequeño en local, grande a diario. https://www.aihero.dev/what-are-evals
- **Lo que dice que no hay:** "There is no automated eval" para su propio skill `/writing-for-agents`; lo comprueba ejecutando el documento a mano. (Contexto distinto: documentos para agentes de código, no aplicaciones con LLM.) https://www.aihero.dev/skills-writing-for-agents
- No encontré en sus páginas una lista de "qué no construir al principio" en evals (paneles, conjuntos grandes, etc.).

## 7. Herramientas: estado de Evalite y sucesor

Verificado en el propio repositorio (API de GitHub y README), no asumido:

- Repositorio: https://github.com/mattpocock/evalite. Descripción del repositorio: "Deprecated and no longer maintained. Langfuse is the recommended replacement: see the README."
- `archived: true`; creado 2024-11-12; último push y último commit en `main`: 2026-11-09T12:06:09Z, fusión del PR #409 "Deprecate Evalite". La API no expone la fecha exacta del archivado; la deprecación se fusionó ese 2026-11-09 y es el último cambio. https://github.com/mattpocock/evalite/pull/409
- README (cita): "Evalite is deprecated. Evalite is no longer maintained." / "The recommended replacement is Langfuse." / "This repo is archived, with open issues and PRs left as they stand. Forks are welcome." https://github.com/mattpocock/evalite
- Última versión publicada en GitHub: `evalite@0.19.0`, 2025-11-06 (se revisaron las tres últimas releases). https://github.com/mattpocock/evalite/releases
- El README es explícito en que no es un reemplazo directo: "Langfuse isn't a drop-in replacement." Diferencias que enumera: Langfuse necesita servidor (Cloud o autoalojado con Docker) mientras que Evalite corre en local sin servidor ni cuenta; entradas, salidas, puntuaciones y trazas se envían a ese servidor. https://github.com/mattpocock/evalite
- Funciones de Evalite que, según su tabla, no tienen equivalente en Langfuse: `evalite.each` (se sustituye llamando a `experiment.run` una vez por variante y comparando en la interfaz), el CLI y el descubrimiento de archivos, `scoreThreshold`, modo watch, caché de modelo, `trialCount`, `only`, `evalite.skip`, `columns`, `evalite export` y almacenamiento local sin configuración. https://github.com/mattpocock/evalite
- Mapeo que da: `evalite(name, { data, task, scorers })` pasa a `langfuse.experiment.run({ name, data, task, evaluators })` con `@langfuse/client` 6.x y OpenTelemetry; los scorers integrados se reemplazan mayormente por autoevals mediante `createEvaluatorFromAutoevals`. https://github.com/mattpocock/evalite
- Langfuse figura como única alternativa recomendada. El README incluye además un "Migration prompt" para pegar en un agente de código. https://github.com/mattpocock/evalite
- La web https://www.evalite.dev sigue respondiendo (título "Test AI-powered apps in TypeScript | Evalite"); el commit de deprecación dice "Replace docs banner with deprecation notice". https://github.com/mattpocock/evalite/commits/main
- Las dos páginas de aihero.dev sobre Evalite (https://www.aihero.dev/evalite-an-early-preview y https://www.aihero.dev/evalite-v1-preview) siguen publicadas sin aviso de deprecación en su texto Markdown (interpretación mía: no se actualizaron tras la deprecación; `updatedAt` 2024-12-02 y 2025-11-28).
- Otros mencionados por él como opciones: Braintrust (plataforma en la nube; "they use rate limits on your evals - which can be frustrating when you're trying to iterate quickly") y la biblioteca autoevals. https://www.aihero.dev/what-are-evals

---

## No encontrado

Para cada punto, nada suyo en las fuentes consultadas:

- **Punto 1 (salidas sin etiqueta).** Ninguna guía sobre qué hacer con salidas nuevas que nadie juzgó, ni sobre comparar la salida nueva con la antigua o con decisiones humanas previas. Lo único son los tres tipos de scorer del punto 5.
- **Punto 2 (variación).** Existe la opción `trialCount`, pero no hay recomendación sobre cuántas repeticiones, ni sobre cómo leer las diferencias entre ellas, ni sobre temperatura fija como estrategia de evaluación.
- **Punto 3 (igualdad entre ejecuciones).** Nada sobre criterios para considerar dos salidas equivalentes entre ejecuciones; solo los scorers de cadenas y de similitud semántica del punto 3.
- **Punto 4 (trazas a conjuntos de datos).** Solo el ciclo conceptual con votos de usuario. No hay procedimiento, formato ni herramienta suya para convertir trazas de producción en casos.
- **Punto 6.** Ninguna lista explícita de "no construyas esto al principio" para evals.
- **Sucesor distinto de Langfuse.** Ni el repositorio ni su sitio nombran otra alternativa.
- **Sobre un proyecto local sin servidor.** El README solo reconoce que Langfuse requiere servidor y no ofrece un reemplazo local.

## Sin verificar

- **Charlas, vídeos, newsletter, publicaciones en redes y cursos de pago.** No se consultaron. No pude buscar su canal de YouTube, charlas ni la newsletter; la búsqueda web general no devolvió contenido suyo sobre evals. Puede haber material fuera de lo leído. En el sitemap hay cursos (por ejemplo https://www.aihero.dev/workshops/ai-sdk-v6-crash-course) cuyo contenido de pago no se abrió; las lecciones de talleres que aparecen en el sitemap (por ejemplo https://www.aihero.dev/workshops/ai-sdk-v6-crash-course/generating-objects-via-output~dkm2k) no se revisaron.
- **Un tuit suyo** sobre evals, que un tercero (Atomic Object, https://spin.atomicobject.com/ai-agent-eval-framework/) dice haberlo inspirado. No se localizó el tuit; no se usa como fuente.
- **Documentación v1 de Evalite** (https://v1.evalite.dev): no se abrió. Se leyó la documentación del repositorio en `main` (guías de configuración, scorers, comparación de variantes y "what is Evalite"). No se leyeron las guías de trazas, CI ni ejecución programática.
- **Fecha exacta del archivado.** La API de GitHub devuelve `archived: true` sin fecha. Solo consta la fusión de la deprecación el 2026-11-09.
- **Si Langfuse sigue siendo su recomendación en otros lugares** (por ejemplo en sus cursos actuales): solo está confirmado en el README del repositorio.
- **Fecha de las páginas de aihero.dev:** las fechas citadas son el campo `updatedAt` de la versión Markdown de cada página; pueden no coincidir con la fecha de primera publicación.
