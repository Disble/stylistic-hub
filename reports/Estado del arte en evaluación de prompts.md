# Estado del arte en evaluación de prompts

Alcance: cómo se evalúa un cambio de prompt en una aplicación con LLM, con énfasis en (a) obtener una respuesta fiable con pocas llamadas al modelo y (b) reutilizar datos que ya existen (salidas pasadas y decisiones humanas de aceptar o rechazar). Todo se leyó el 2026-12-19 en la fuente primaria (artículo, documentación del proveedor o entrada original del autor) mediante descarga directa de la página. Cada afirmación factual lleva su URL. Lo que es interpretación mía va marcado como **Interpretación**; lo que viene de conocimiento general y no se pudo confirmar hoy está en "Sin verificar". No hay diseño ni recomendaciones para la aplicación: la única valoración es la columna "¿Encaja?" de la tabla final.

Contexto asumido (dado por quien encargó el informe): salida de tipo lista de sugerencias ancladas a fragmentos, unas 30 partes, unas 470 decisiones humanas de prompts anteriores, no determinismo medido (60 % de sugerencias idénticas entre ejecuciones), coste de unos 0,04 USD por llamada dominado por tokens de salida.

## Resumen

1. **La unidad estadística es la parte, no la sugerencia.** Miller trata las preguntas agrupadas con errores estándar por conglomerados y muestra que ignorar el agrupamiento puede subestimar el error hasta 3 veces en evals reales de Anthropic. Las ~470 sugerencias de 30 partes no son 470 observaciones independientes. https://arxiv.org/html/2411.00640 · https://www.anthropic.com/research/statistical-approach-to-model-evals
2. **La comparación pareada es la reducción de varianza "gratis".** Comparar dos prompts sobre las mismas partes y analizar la diferencia por parte reduce la varianza mientras los dos prompts estén correlacionados en qué partes son fáciles o difíciles; Miller lo recomienda siempre que sea viable. https://arxiv.org/html/2411.00640
3. **Repetir ayuda poco más allá de pocas repeticiones.** Repetir cada caso K veces solo divide la parte de varianza "dentro de la pregunta"; en el ejemplo de Miller, pasar de K=1 a K=2 reduce la varianza total en 1/3, a K=4 en 1/2 y el tope es 2/3. Más partes distintas reducen la otra parte. https://arxiv.org/html/2411.00640
4. **Con ~30 casos, el intervalo basado en el teorema central del límite no es fiable.** Bowyer et al. (2025) muestran que subestima la incertidumbre con menos de unos cientos de datos y recomiendan intervalos de Wilson o bayesianos; los bayesianos admiten datos agrupados y métricas que no son medias, como F-scores. https://arxiv.org/html/2503.01747
5. **Reutilizar salidas viejas permite medir lo que coincide, no lo nuevo.** La evaluación contrafactual con datos registrados exige corregir por la diferencia entre la política que generó los datos y la política nueva (pesos de propensidad o modelo de recompensa); sin eso, los datos pasados "no representan fielmente las proporciones de acciones" de la política nueva. https://arxiv.org/abs/1103.4601
6. **El campo más cercano, corrección gramatical (GEC), compara por solapamiento de ediciones con referencia humana y pondera la precisión sobre la cobertura (F0,5).** Es la analogía directa para "sugerencias ancladas a un fragmento", con la salvedad de que allí la referencia es un conjunto de ediciones correctas, no decisiones de aceptar/rechazar sobre salidas de sistema. https://aclanthology.org/W14-1701/ · https://aclanthology.org/P17-1074/
7. **Seleccionar casos informativos y detenerse pronto reduce llamadas, pero casi toda la literatura asume miles de ítems y muchos modelos ya evaluados.** tinyBenchmarks, anchor points y PromptEval necesitan resultados previos de muchos modelos o prompts sobre el mismo benchmark; con 30 casos y 2 prompts no hay de dónde "tomar fuerza". https://arxiv.org/abs/2402.14992 · https://arxiv.org/abs/2309.08638 · https://arxiv.org/abs/2405.17202
8. **El no determinismo es documentado por los proveedores, y temperatura 0 no lo elimina.** Anthropic lo dice expresamente; además, su página de deprecaciones indica que `temperature`, `top_p` y `top_k` están eliminados en la versión de API 2026-10-21 (devuelven error 400). https://platform.claude.com/docs/en/about-claude/glossary · https://platform.claude.com/docs/en/about-claude/model-deprecations
9. **Palancas de coste del proveedor, hoy documentadas:** la API de lotes de Anthropic da 50 % de descuento en entrada y salida, con la mayoría de lotes terminando en menos de 1 hora y un máximo de 24 horas; la caché de prompts solo abarata la entrada (lectura entre 0,025x y 0,1x del precio base según el modelo). Con la salida dominando el coste, la caché ayuda poco y el lote ayuda de forma proporcional. https://platform.claude.com/docs/en/about-claude/pricing · https://platform.claude.com/docs/en/build-with-claude/batch-processing
10. **Los optimizadores de prompts ahorran llamadas con minilotes y descarte temprano, no con estadística fina:** MIPRO evalúa en minilotes, GEPA prueba cada candidato en un minilote y solo si mejora lo evalúa en un conjunto mayor, TRIPLE usa identificación de mejor brazo con presupuesto fijo (successive halving). https://arxiv.org/html/2406.11695 · https://arxiv.org/html/2507.19457 · https://arxiv.org/html/2402.09723

---

## 1. Estadística de comparar dos prompts sobre los mismos casos

### 1.1 Qué dice Miller ("Adding Error Bars to Evals", y la entrada de Anthropic)

- Método. Evan Miller (2024) trata las preguntas de un eval como una muestra de una superpoblación y da fórmulas para error estándar, comparación de dos modelos y planificación del tamaño. Anthropic lo resume en cinco recomendaciones: usar el teorema central del límite, agrupar errores estándar, reducir varianza dentro de las preguntas, analizar diferencias pareadas y usar análisis de potencia. https://arxiv.org/abs/2411.00640 · https://www.anthropic.com/research/statistical-approach-to-model-evals
- Repeticiones. Si cada pregunta se responde K veces y se usa la media por pregunta, la varianza condicional baja a σ²/K; cuando E[σ²]/K es mucho menor que Var(x), subir K casi no cambia el error estándar. En su ejemplo (puntuación binaria, dificultad uniforme) la varianza total pasa a Var(K=1)·(1+2/K)/3: reducción de 1/3 con K=2, 1/2 con K=4, 5/9 con K=6, tope 2/3. https://arxiv.org/html/2411.00640
- Reducción de varianza adicional: probabilidades del siguiente token (elimina la varianza condicional cuando la respuesta es una sola elección sin generación larga). No aplica a salidas largas con razonamiento o listas. Miller indica además que no debe ajustarse la temperatura para reducir la varianza de las puntuaciones. https://arxiv.org/html/2411.00640
- Diferencias pareadas. La varianza pareada es Var(sA)+Var(sB)−2Cov(sA,sB) dividida por n; baja si los dos modelos coinciden en qué preguntas son fáciles o difíciles. Miller dice que, como las puntuaciones suelen estar positivamente correlacionadas incluso entre modelos no relacionados, la diferencia pareada es una reducción "gratis" y la recomienda "siempre que sea viable". Da también la versión pareada y agrupada del error estándar. https://arxiv.org/html/2411.00640
- Agrupamiento. Cuando las preguntas vienen en grupos relacionados (varias preguntas sobre el mismo pasaje), el error estándar agrupado puede ser más de 3 veces el ingenuo en dos evals reales. https://arxiv.org/html/2411.00640
- Potencia. Da una fórmula del número de preguntas n necesario según nivel de significación, potencia y efecto mínimo detectable, pareada y con K_A, K_B repeticiones por modelo. Sirve también para decidir cuántas preguntas submuestrear o qué K usar. https://arxiv.org/html/2411.00640
- Límites. Su recomendación nº 1 es usar el teorema central del límite, pensado para evals de cientos o miles de preguntas (véase 1.2). Sus fórmulas suponen puntuación por pregunta con una media; una puntuación por parte basada en conjuntos de sugerencias (precisión, F0,5) es una razón (cociente), no una media simple. https://www.anthropic.com/research/statistical-approach-to-model-evals

**Interpretación.** En este problema el "conglomerado" natural es la parte (30), y las sugerencias dentro de una parte comparten texto, tema y estilo del autor. La diferencia pareada por parte (prompt B menos prompt A, calculada sobre las mismas partes) es la cantidad que Miller propone analizar. Las repeticiones solo reducen el término condicional; lo medido (13 % de sugerencias presentes en una sola ejecución) indica que ese término no es despreciable, pero la fórmula de Miller dice que el beneficio se aplana pronto.

### 1.2 Muestras pequeñas

- Bowyer, Aitchison e Ivanova (2025), "Position: Don't Use the CLT in LLM Evals With Fewer Than a Few Hundred Datapoints": los intervalos basados en el teorema central del límite subestiman la incertidumbre en conjuntos pequeños y especializados. En simulaciones con N=3, 10, 30 y 100, solo el intervalo creíble bayesiano y el de Wilson alcanzan la cobertura nominal con N pequeño; con datos agrupados, ni el CLT simple ni el agrupado dan cobertura correcta. Recomiendan alternativas frecuentistas y bayesianas fáciles de implementar y ofrecen una biblioteca en Python. Indican que los métodos bayesianos se extienden a datos agrupados y a métricas que no son medias de variables independientes, como los F-scores. https://arxiv.org/abs/2503.01747 · https://arxiv.org/html/2503.01747
- Remuestreo bootstrap pareado: Koehn (2004) describe remuestreo bootstrap para significación estadística de diferencias entre sistemas con BLEU y afirma que, "incluso con tamaños de prueba de solo 300 frases", puede dar garantías de que las diferencias son reales. Berg-Kirkpatrick, Burkett y Klein (2012) y Dror et al. (2018) son las referencias de la comunidad de PLN sobre pruebas de significación; de ellos solo comprobé el título y los datos bibliográficos. https://aclanthology.org/W04-3250.pdf · https://aclanthology.org/D12-1091/ · https://aclanthology.org/P18-1128/
- Para Hamel Husain, los intervalos de confianza con pocos ejemplos son anchos: "por debajo de 60 ejemplos los intervalos de confianza suelen ser demasiado anchos para una conclusión útil" (refiriéndose a validar un juez). https://hamel.dev/blog/posts/llm-judge/

### 1.3 Más ítems frente a más repeticiones

Miller separa dos fuentes de varianza: la de elegir preguntas de la superpoblación y la condicional de la respuesta dada la pregunta. Las repeticiones solo atacan la segunda; las preguntas nuevas atacan la primera (fórmula de potencia con n preguntas y K repeticiones). https://arxiv.org/html/2411.00640

---

## 2. Reducir llamadas: subconjuntos, muestreo, parada temprana, carreras

- **Anchor points** (Vivek, Ethayarajh, Yang, Kiela, 2023). Método: seleccionar pocos puntos cuya confianza correcta está fuertemente correlacionada con muchos otros entre modelos; con 1 a 30 puntos clasifican modelos mejor que muestreo uniforme en 87 pares modelo-prompt. Necesita: salidas de muchos modelos ya evaluados sobre el mismo conjunto; en los seis benchmarks de clasificación del artículo la señal es la confianza en la clase correcta. No encaja con salidas en forma de lista libre. https://arxiv.org/abs/2309.08638
- **tinyBenchmarks** (Polo et al., 2024). Método: elegir ejemplos mediante muestreo estratificado, agrupamiento de la corrección de LLM ya evaluados, o estrategias basadas en teoría de respuesta al ítem (IRT). Resultado: ~100 ejemplos curados de MMLU (14 000) estiman la exactitud dentro de 1,9 %. Necesita: un conjunto grande de modelos ya evaluados para ajustar el modelo IRT, y acierto binario por ejemplo. https://arxiv.org/abs/2402.14992 · https://arxiv.org/html/2402.14992
- **PromptEval** (Polo et al., 2024). Método: estimar el rendimiento de muchos prompts "tomando fuerza" entre prompts y ejemplos; con presupuesto equivalente a dos evaluaciones de un solo prompt estima cuantiles de rendimiento de 100 plantillas en MMLU. Útil también para identificar el mejor prompt. Necesita: muchos prompts candidatos y ejemplos de acierto/fallo; se evaluó en MMLU, BIG-bench Hard y LMentry. https://arxiv.org/abs/2405.17202
- **Pruebas adaptativas** (psicometría). Zhuang et al. (2023, versión posterior: "Position: AI Evaluation Should Learn from How We Test Humans") proponen sustituir la evaluación estática por pruebas adaptativas que estiman características del ítem y del evaluado; se centra en benchmarks grandes. https://arxiv.org/abs/2306.10512
- **Active testing** (Kossen et al., 2021): elegir qué puntos de prueba etiquetar con estrategias de adquisición para evaluar con menos etiquetas. Pensado para el coste de etiquetar datos de prueba con un modelo de la tarea. https://arxiv.org/abs/2103.05331
- **Inferencia secuencial / parada temprana.** Johari, Pekelis y Walsh (2015) definen valores p e intervalos "siempre válidos" para pruebas A/B que se miran de forma continua, de modo que se puede decidir en cualquier momento sin invalidar la inferencia. Es A/B de tráfico, no evals de LLM; no encontré una fuente primaria específica de LLM (véase "No encontrado"). https://arxiv.org/abs/1512.04922
- **Successive halving / successive rejects.** Jamieson y Talwalkar (2015) para identificación de mejor brazo y optimización de hiperparámetros con presupuesto fijo. TRIPLE (Shi et al., 2024) lo aplica a selección de prompts y reporta que TRIPLE-SH y TRIPLE-CR superan al muestreo uniforme con presupuestos de 5 evaluaciones por prompt en promedio (150 en total para 30 prompts). Pensado para muchos candidatos; con 2 prompts no hay descarte útil. https://arxiv.org/abs/1502.07943 · https://arxiv.org/html/2402.09723
- **Evaluar solo lo que el cambio puede afectar.** No encontré una fuente primaria que lo formalice como método para prompts. Las herramientas lo cubren en parte con comparación por caso: Braintrust permite fijar una línea base y ordenar por regresiones para ver los casos más afectados. https://www.braintrust.dev/docs/evaluate/compare-experiments

**Interpretación.** Los métodos de selección de ítems (anchor, tiny, IRT, PromptEval) amortizan un coste previo grande (muchos modelos o prompts evaluados) sobre miles de ítems. Con 2 prompts y 30 partes no hay esa base. Los que sí pasan al tamaño pequeño son los de naturaleza estadística general: pareado, agrupado, intervalos de muestra pequeña y parada secuencial.

---

## 3. Reutilizar datos registrados sin volver a ejecutar

### 3.1 Evaluación fuera de política (off-policy / contrafactual)

- Qué es. Evaluar una política nueva con datos de contexto, acción y recompensa registrados por otra política. Dudík, Langford y Li (2011) señalan el problema clave: los datos pasados "típicamente no representan fielmente las proporciones de acciones" que tomaría la política nueva; los enfoques previos usan un modelo de recompensa (sesgo alto) o un modelo de la política pasada (varianza alta), y proponen la combinación "doblemente robusta". https://arxiv.org/abs/1103.4601
- Con listas. Swaminathan et al. (2016) tratan la evaluación de políticas que recomiendan un conjunto ordenado de elementos (slates) con datos registrados y derivan condiciones, más débiles que heurísticas previas, bajo las que su estimador es insesgado. https://arxiv.org/abs/1605.04812
- Aprendizaje con retroalimentación registrada: propensidad (ponderación inversa) y cotas que dependen de la varianza del estimador (Swaminathan y Joachims, 2015). https://arxiv.org/abs/1502.02362
- Qué se puede concluir de salidas viejas sobre un prompt nuevo. De las fuentes anteriores se deduce que se necesita o bien las probabilidades con las que la política vieja produjo cada salida, o bien un modelo de recompensa fiable; los artículos no tratan salidas de texto libre de LLM.

**Interpretación.** Las decisiones humanas existentes sólo cubren lo que los prompts antiguos propusieron. Para una sugerencia nueva, sin decisión previa, no hay etiqueta; para una sugerencia que reaparece con el mismo anclaje y contenido, la decisión previa es una etiqueta reutilizable. Que una sugerencia "no aparezca" en el prompt nuevo no equivale a que se rechace: un rechazo previo ausente es una mejora (menos ruido) y un aceptado ausente es una pérdida, pero ambas lecturas dependen de que la ausencia no sea azar de una ejecución (lo medido: 11 % de aceptadas y 25 % de rechazadas aparecen en algunas ejecuciones y no en otras). Es un problema de datos faltantes no aleatorios; las fuentes citadas no lo resuelven para texto libre y no encontré un artículo que lo haga (véase "No encontrado").

### 3.2 Conjuntos "dorados" y trazas de producción

- Hamel Husain y Shreya Shankar: los conjuntos de prueba para integración continua son pequeños (en muchos casos más de 100 ejemplos) y hechos a propósito; cubren funciones centrales, pruebas de regresión de errores pasados y casos límite. Las evaluaciones en CI protegen contra regresiones conocidas; la monitorización en línea encuentra fallos en tráfico real. https://hamel.dev/blog/posts/evals-faq/
- Herramientas: Langfuse permite crear casos de prueba "con trazas reales de producción" y añadir ítems desde una traza. https://langfuse.com/docs/evaluation/experiments/overview
- Recomendaciones de los mismos autores sobre cuándo parar el análisis de errores: hasta saturación teórica, revisando al menos 100 trazas y más mientras se siga aprendiendo. https://hamel.dev/blog/posts/evals-faq/

---

## 4. Salidas nuevas sin etiquetar: PPI y jueces LLM

### 4.1 Prediction-powered inference y variantes

- **PPI** (Angelopoulos, Bates, Fannjiang, Jordan, Zrnic, 2023). Combina un conjunto pequeño con valor verdadero (patrón oro) con un conjunto grande de predicciones de un modelo y entrega intervalos de confianza válidos sin supuestos sobre el modelo; predicciones más precisas dan intervalos más pequeños. Datos necesarios: pares (X, Y) etiquetados y un conjunto grande sin etiquetar con las predicciones. https://arxiv.org/abs/2301.09633 · https://arxiv.org/html/2301.09633
- **PPI++** (Angelopoulos, Duchi, Zrnic, 2023): se adapta a la calidad de las predicciones y siempre mejora los intervalos clásicos que solo usan los datos etiquetados. https://arxiv.org/abs/2311.01453
- **Active statistical inference** (Zrnic y Candès, 2024): con presupuesto de etiquetas, un modelo identifica qué puntos conviene etiquetar (incertidumbre alta) y confía en la predicción donde está seguro. https://arxiv.org/abs/2403.03208
- **Confidence-Driven Inference** (Gligorić et al., 2024): combina anotaciones de un LLM con sus indicadores de confianza para elegir qué anotaciones humanas recolectar. https://arxiv.org/abs/2408.15204
- **AutoEval Done Right** (Boyeau et al., 2024): datos sintéticos etiquetados por IA para reducir anotaciones humanas manteniendo ausencia de sesgo; reportan aumentar el tamaño muestral humano efectivo hasta un 50 % en experimentos con GPT-4. https://arxiv.org/abs/2403.07008
- Límites. Todos estos métodos estiman cantidades promedio (medias, cuantiles, coeficientes) y exigen que el subconjunto etiquetado sea una muestra aleatoria (o con probabilidades conocidas) de la población sobre la que se quiere inferir. No tratan directamente salidas en forma de conjunto con emparejamiento de elementos. https://arxiv.org/abs/2301.09633

**Interpretación.** Las 470 decisiones son etiquetas de salidas de prompts anteriores; no son una muestra aleatoria de las salidas del prompt nuevo. Eso rompe la condición de muestreo de PPI para el prompt nuevo, salvo que se etiqueten (por humano) algunas salidas nuevas elegidas al azar.

### 4.2 Calibrar un juez LLM contra decisiones humanas

- **Zheng et al. (2023, MT-Bench).** Jueces fuertes como GPT-4 coinciden con preferencias humanas en más del 80 %, el mismo nivel que entre humanos; documentan sesgos de posición, verbosidad y autoapreciación, y capacidad de razonamiento limitada. https://arxiv.org/abs/2306.05685 · https://arxiv.org/html/2306.05685
- **Shankar et al. (2024), "Who Validates the Validators?" (EvalGen).** Los evaluadores generados por LLM heredan los problemas de los LLM y requieren validación humana; piden a la persona que califique un subconjunto de salidas y usan esas calificaciones para elegir implementaciones mejor alineadas. Identifican la "deriva de criterios": se necesitan criterios para calificar salidas, pero calificar salidas ayuda a definir los criterios, y algunos criterios dependen de las salidas observadas. https://arxiv.org/abs/2404.12272
- **Husain y Shankar (guía práctica).** Un juez LLM debe devolver Pass/Fail binario para un fallo concreto y validarse contra etiquetas humanas con TPR y TNR en un conjunto reservado; plan de 100 a 200 ejemplos etiquetados por modo de fallo, con reparto entrenamiento/desarrollo/prueba (10-20 %, 40-45 %, 40-45 %); al menos 50 aprobados y 50 fallidos para depurar desacuerdos. https://hamel.dev/blog/posts/evals-faq/ · https://hamel.dev/blog/posts/llm-judge/
- **Cuándo NO usar un juez, según esos autores.** Si una aserción o expresión regular detecta el error, el coste es mínimo y es preferible; un juez alineado solo vale la pena si el modo de fallo justifica la inversión; los evaluadores caros se reservan para problemas que se iterarán repetidamente. También desaconsejan las métricas genéricas "listas para usar" y las escalas Likert 1-5 frente a pass/fail. https://hamel.dev/blog/posts/evals-faq/ · https://hamel.dev/blog/posts/evals/
- Husain y Shankar recomiendan empezar con un modelo potente para desarrollar el juez y probar luego modelos más pequeños midiendo cuánta exactitud se pierde. https://hamel.dev/blog/posts/evals-faq/

**Interpretación.** Aquí ya existen etiquetas humanas reales de la propia tarea (aceptar/rechazar), que es lo que EvalGen y Husain piden para validar un juez. La salvedad: son 86 rechazos y 384 aceptados, y la guía pide al menos unos 50 de cada clase solo para depurar un juez y unos 100 por modo de fallo para validarlo. La tarea además es un juicio sobre texto libre anclado, no un único modo de fallo.

---

## 5. Salidas en forma de conjunto o ancladas a un fragmento: evaluación en corrección gramatical (GEC)

### 5.1 El esquema básico

- Se compara el conjunto de ediciones propuestas por el sistema con el conjunto de ediciones de referencia humanas; se calculan precisión, cobertura (recall) y medida F. Este es el planteamiento de las tareas HOO y de M2. https://aclanthology.org/N12-1067/ · https://aclanthology.org/N12-1067.pdf
- **M2 / MaxMatch** (Dahlmeier y Ng, 2012). Problema que resuelve: una misma corrección puede expresarse con ediciones de distinta granularidad. Método: construir un retículo de ediciones a partir de la distancia de Levenshtein entre original y salida del sistema, y por camino más corto elegir el conjunto de ediciones con el máximo solapamiento con el patrón oro; luego puntuar con F1. https://aclanthology.org/N12-1067.pdf
- **CoNLL-2014** (Ng et al., 2014). La métrica pasó de F1 a **F0,5** para "enfatizar la precisión sobre la cobertura"; F0,5 pondera la precisión el doble que la cobertura. Motivo textual: cuando un corrector se usa en la práctica, es importante que sus correcciones propuestas sean muy precisas para ganar la aceptación del usuario; no proponer una corrección no es tan grave como proponer una errónea. Los anotadores eran dos, independientes, y se permitió que los equipos propusieran respuestas alternativas, tras lo cual "la F0,5 de todos los equipos mejora". https://aclanthology.org/W14-1701.pdf
- **ERRANT** (Bryant, Felice, Briscoe, 2017). Extrae y clasifica ediciones automáticamente con una alineación lingüísticamente mejorada (coste Damerau-Levenshtein); la comparación se reduce a contar coincidencias: una edición con el mismo tramo y la misma corrección en hipótesis y referencia es un verdadero positivo; las no emparejadas son falsos positivos y falsos negativos. Para que el emparejamiento funcione, hipótesis y referencias deben procesarse igual: una edición [have eating → has eaten] no coincide con [have → has] + [eating → eaten] aunque den el mismo texto, y por eso ERRANT reprocesa también las referencias. Con referencias automáticas no encontraron diferencia significativa frente a las humanas (bootstrap, p > 0,05). https://aclanthology.org/P17-1074.pdf
- **BEA-2019** evaluó los sistemas con F0,5 de ERRANT, que permite informar una gama más amplia de estadísticas (por tipo de error). https://aclanthology.org/W19-4406.pdf

### 5.2 Problemas conocidos del emparejamiento

- M2 puede inflar la puntuación porque elige dinámicamente los límites de edición: entre dos anotaciones elige la que da dos verdaderos positivos en lugar de uno, y fusiona dos falsos positivos cercanos en uno. ERRANT lo documenta con ejemplos y con la observación de que M2 produce F0,5 ligeramente más altos. https://aclanthology.org/P17-1074.pdf
- Napoles et al. (2015): construyeron una verdad de referencia por evaluación humana de los sistemas de CoNLL-2014 y encontraron que métricas como MaxMatch e I-measure "no correlacionan bien" con ella; proponen GLEU, variante de BLEU que tiene en cuenta el texto fuente y las referencias, con mejor correlación humana. Señalan además que M2 no distingue entre "sin cambio" y "ediciones erróneas" y que las ediciones de frase larga se pueden explotar. https://aclanthology.org/P15-2097.pdf
- Felice y Briscoe (2015): las métricas P/R/F basadas en ediciones "pueden fallar cuando las ediciones no son idénticas" y subestimar el rendimiento; proponen el I-measure, con alineación globalmente óptima entre fuente, hipótesis y referencia al nivel de token. https://aclanthology.org/N15-1060.pdf
- La evaluación es inherentemente subjetiva y depende de pocas referencias; CoNLL-2014 mitigó esto con dos anotadores y respuestas alternativas (véase 5.1). https://aclanthology.org/W14-1701.pdf

### 5.3 Qué traslada y qué no

Hecho: en GEC la unidad emparejada es la edición (tramo + corrección), el emparejamiento puede ser exacto (ERRANT) o por solapamiento máximo (M2), y la métrica preferida pondera precisión sobre cobertura porque proponer algo erróneo cuesta más que omitir.

**Interpretación (qué sí traslada).** (a) Emparejar sugerencias entre ejecuciones por anclaje (tramo) y por contenido, no solo por texto idéntico, es el mismo problema de los límites de edición; los resultados de ERRANT y M2 muestran que la granularidad del emparejamiento cambia las cifras, así que la regla de emparejamiento debe fijarse antes de comparar. (b) La ponderación F0,5 corresponde a una preferencia explícita de producto ("una sugerencia mala cuesta más que una omisión"); en la tarea aquí descrita esa preferencia la fijaría quien decide, no la literatura. (c) La referencia en GEC es incompleta y se amplía con alternativas, igual que aquí las decisiones previas cubren solo lo que antes se propuso.

**Interpretación (qué no traslada).** En GEC la referencia es "lo correcto" independiente del sistema; aquí las etiquetas son decisiones sobre salidas de sistemas anteriores, por lo que lo que nunca se propuso no tiene etiqueta (ni de aceptación ni de rechazo).

---

## 6. No determinismo

- **Anthropic.** "Incluso con temperatura 0, los resultados no serán totalmente deterministas, y entradas idénticas pueden dar salidas diferentes entre llamadas", tanto en inferencia propia como en proveedores en la nube de terceros. https://platform.claude.com/docs/en/about-claude/glossary
- **Anthropic: parámetros eliminados.** `temperature`, `top_p` y `top_k` figuran como "eliminados en la versión de API 2026-10-21": devuelven error 400; antes ya devolvían error con valor no predeterminado en Claude 4.7 y posteriores. La recomendación es omitirlos y guiar el comportamiento con el prompt. En las páginas de mensajes, precios y lotes que leí no aparece un parámetro `seed`. https://platform.claude.com/docs/en/about-claude/model-deprecations
- **OpenAI.** El parámetro `seed` ofrece salidas "mayormente" consistentes; hay que comprobar `system_fingerprint`: si semilla, parámetros y huella coinciden, las salidas serán "mayormente" idénticas, con "una pequeña probabilidad" de diferir. Esa página es el cuaderno de recetas (función descrita como beta cuando se escribió). https://cookbook.openai.com/examples/reproducible_outputs_with_the_seed_parameter
- **Causa.** Thinking Machines (Horace He y colaboradores, 2025) sostiene que la hipótesis "concurrencia + coma flotante" no explica el fenómeno; la causa es la falta de invarianza al tamaño de lote de los núcleos: la salida de una petición depende de las peticiones paralelas porque la carga del servidor cambia el tamaño de lote. Presentan núcleos invariantes al lote como solución. https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/
- **Medición.** Atil et al. (2024): cinco LLM configurados como deterministas, ocho tareas, 10 ejecuciones; variaciones de exactitud de hasta 15 % entre ejecuciones y una brecha entre el mejor y el peor caso de hasta 70 %; ningún modelo repite exactitud de forma consistente en todas las tareas; proponen TARr@N y TARa@N (tasa de acuerdo total en N ejecuciones sobre salida bruta y sobre respuesta analizada). https://arxiv.org/abs/2408.04667
- **Repeticiones en las herramientas.** promptfoo guarda en caché por separado cada índice de repetición (`--repeat`), de modo que re-ejecutar reproduce cada repetición desde caché; LangSmith permite `num_repetitions` para evaluar cada ejemplo varias veces. https://www.promptfoo.dev/docs/configuration/caching/ · https://docs.smith.langchain.com/evaluation/how_to_guides/repetition
- **Votación mayoritaria / autoconsistencia.** Wang et al. (2022): muestrear varios caminos de razonamiento y elegir la respuesta más consistente mejora el razonamiento en cadena de pensamiento. Opera sobre respuestas finales únicas. https://arxiv.org/abs/2203.11171
- **Interpretación.** Para listas de sugerencias no hay un equivalente documentado de "voto mayoritario"; una analogía sería puntuar cada sugerencia por la fracción de repeticiones en que aparece, pero no encontré una fuente que lo valide como unidad de evaluación (véase "No encontrado"). Mide además, según la guía de Miller, que se analicen medias por pregunta sobre K repeticiones, sin ajustar la temperatura. https://arxiv.org/html/2411.00640

---

## 7. Palancas de coste del proveedor (precios de la documentación de Anthropic al 2026-12-19)

Fuente única de precios: https://platform.claude.com/docs/en/about-claude/pricing (más la página de lotes y la de caché enlazadas abajo). Los precios son por millón de tokens (MTok).

| Modelo | Entrada | Salida | Entrada en lotes | Salida en lotes |
| - | - | - | - | - |
| Claude Fable 5.2 | 8 USD | 40 USD | 4 USD | 20 USD |
| Claude Opus 5.5 | 4 USD | 20 USD | 2 USD | 10 USD |
| Claude Sonnet 5.5 | 2 USD | 10 USD | 1 USD | 5 USD |
| Claude Haiku 5.5 (prompts hasta 100 000 tokens) | 0,10 USD | 0,50 USD | 0,05 USD | 0,25 USD |

- **API de lotes (Anthropic).** 50 % de descuento en entrada y salida; hasta 100 000 peticiones o 256 MB por lote; la mayoría de lotes termina en menos de 1 hora; los resultados están disponibles cuando todo termina o a las 24 horas, y el lote caduca si no termina en 24 horas. https://platform.claude.com/docs/en/about-claude/pricing · https://platform.claude.com/docs/en/build-with-claude/batch-processing
- **Caché de prompts (Anthropic).** Escritura a 5 minutos: 1,25x el precio base de entrada; escritura a 1 hora: 2x; lectura: de 0,025x a 0,1x según el modelo (0,05x en Opus 5.5 y Sonnet 5.5, 0,025x en Fable 5.2, 0,1x en el resto). Los multiplicadores se acumulan con el descuento de lotes. La caché de 5 minutos se amortiza tras una lectura. Mínimo de 512 tokens cacheables en los modelos actuales de la tabla. Solo afecta a tokens de entrada. https://platform.claude.com/docs/en/about-claude/pricing · https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- **OpenAI.** La API de lotes ofrece 50 % de descuento frente a las APIs síncronas, con ventana de finalización fija de 24 h. No tomo precios de OpenAI. https://platform.openai.com/docs/guides/batch
- **Modelos más baratos como sustitutos.** Husain y Shankar sugieren desarrollar el juez con un modelo potente y probar después modelos más pequeños midiendo la pérdida de exactitud (para jueces, no para el prompt principal). https://hamel.dev/blog/posts/evals-faq/ Sobre si el orden de prompts se conserva al cambiar de modelo: S2LPP (Cheng et al., 2025) muestra consistencia de preferencia de prompts entre LLM de distinto tamaño en preguntas y respuestas e inferencia del lenguaje natural, y propone elegir plantillas con un modelo pequeño para uno mayor https://arxiv.org/abs/2505.20097 ; en sentido contrario, Rakotonirina et al. (2023) hallan caída de rendimiento al llevar prompts a otro modelo https://arxiv.org/abs/2302.09865 y PromptBridge (2025) describe "deriva de modelo" entre modelos distintos, a veces severa https://arxiv.org/abs/2512.01420 . Ninguno evalúa tareas de sugerencias de escritura.

**Interpretación (aritmética, no consejo).** Con el coste medido de 0,04 USD por llamada, 180 llamadas son unos 7,20 USD a precio estándar; el descuento de 50 % de la API de lotes lo llevaría a unos 3,60 USD si el cobro fuera proporcional. La tabla de precios muestra que Haiku 5.5 es 20 veces más barato que Sonnet 5.5 en lista (0,10/0,50 frente a 2/10 USD por MTok), pero la transferencia del orden de prompts entre modelos no está demostrada para esta tarea. Dado que la salida domina el coste, la caché de entrada ahorra poco.

---

## 8. Herramientas de evaluación (solo funciones documentadas)

- **promptfoo.** Caché en disco de respuestas por proveedor, solicitud y configuración (14 días de TTL por defecto); no cachea errores; con `--repeat` cada repetición tiene su propio espacio de caché; `--no-cache` fuerza llamadas nuevas. Su guía de migración desde OpenAI Evals sitúa las evaluaciones como casos (`tests`) con aserciones (`assert`) y el cierre de la API de OpenAI Evals el 2026-11-30. https://www.promptfoo.dev/docs/configuration/caching/ · https://platform.openai.com/docs/guides/evals
- **Inspect AI.** Caché de salidas del modelo para evitar llamadas repetidas; la clave incluye modelo y URL base, argumentos del constructor, historial de mensajes, número de época, configuración de generación y herramientas activas; caduca por defecto a la semana; recomienda nombres de modelo versionados para invalidar al cambiar de versión. https://inspect.aisi.org.uk/caching.html
- **DSPy.** Caché en memoria y en disco de las llamadas al modelo activada por defecto, más una capa de caché de prompts del proveedor que DSPy no controla. https://raw.githubusercontent.com/stanfordnlp/dspy/main/docs/docs/tutorials/cache/index.md
- **Langfuse.** Experimentos sobre conjuntos de datos (alojados o locales) comparables en la interfaz; permite ejecutar experimentos sobre versiones fijas de un conjunto de datos para reproducir o comparar contra una línea base; ítems creados desde trazas de producción. https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk · https://langfuse.com/docs/evaluation/experiments/overview
- **Braintrust.** Cada ejecución se guarda como experimento comparable; modo de comparación con columna de delta de puntuación por caso, ordenación por regresiones, vista de diferencias y línea base persistente (útil en CI). La documentación menciona ensayos (trials) para técnicas avanzadas; no leí su detalle. https://www.braintrust.dev/docs/evaluate/run-evaluations · https://www.braintrust.dev/docs/evaluate/compare-experiments
- **LangSmith.** Parámetro `num_repetitions` para repetir cada ejemplo del conjunto de datos. https://docs.smith.langchain.com/evaluation/how_to_guides/repetition
- **OpenAI Evals.** La API y el panel se cierran el 2026-11-30 según la propia documentación, que ofrece una guía de migración a promptfoo. https://platform.openai.com/docs/guides/evals

**Interpretación.** Ninguna de las herramientas leídas documenta, en las páginas citadas, reutilizar salidas antiguas con cambios de prompt (la clave de caché incluye el prompt, por lo que un prompt nuevo no reutiliza nada) ni estimaciones de varianza pareada o agrupada integradas; la caché sirve para repetir exactamente la misma llamada. Esto es lo que se desprende de la documentación citada, no una afirmación sobre todas sus funciones.

---

## 9. Literatura de optimización de prompts: trucos de presupuesto de evaluación

- **OPRO** (Yang et al., 2023): el LLM propone prompts nuevos a partir de la trayectoria de prompts con sus puntuaciones; el artículo no se centra en el presupuesto de evaluación. https://arxiv.org/abs/2309.03409
- **MIPRO** (Opsahl-Ong et al., 2024): evalúa sobre minilotes de datos en lugar del conjunto completo en cada iteración, justificado por la robustez de la optimización bayesiana al ruido; en su configuración, 50 ensayos de evaluación completa equivalen a unos 300 ensayos de minilote. https://arxiv.org/html/2406.11695
- **GEPA** (Agrawal et al., 2025): cada candidato se prueba primero en un minilote y solo si mejora se evalúa en un conjunto mayor; mantiene un frente de Pareto por instancia; reporta hasta 35 veces menos ejecuciones que GRPO y superar a MIPROv2. https://arxiv.org/abs/2507.19457 · https://arxiv.org/html/2507.19457
- **TRIPLE** (Shi et al., 2024): selección de prompts como identificación de mejor brazo con presupuesto fijo (successive halving y continuously reject). https://arxiv.org/html/2402.09723
- **Successive rejects / halving** (Jamieson y Talwalkar, 2015): base teórica de los descartes por rondas. https://arxiv.org/abs/1502.07943

**Interpretación.** El truco común es una prueba barata previa (minilote) que filtra candidatos antes de una evaluación cara. Es un filtro de descarte, no una prueba de significación: sirve para elegir entre muchos candidatos, no para certificar que uno solo es mejor.

---

## Tabla final

| Método | Qué ahorra o mejora | Qué necesita | ¿Encaja con 30 casos y salida en lista? | Fuente |
| - | - | - | - | - |
| Diferencia pareada por caso | Reduce varianza al compararse sobre las mismas partes | Mismas partes con ambos prompts | Sí: es la comparación natural y no depende del tamaño; la puntuación por parte debe definirse sobre un conjunto de sugerencias | https://arxiv.org/html/2411.00640 |
| Errores estándar por conglomerados (parte = conglomerado) | Evita subestimar el error hasta 3x | Identificar el grupo de cada observación | Sí: las sugerencias de una parte no son independientes | https://arxiv.org/html/2411.00640 |
| Repeticiones K y fórmula de Miller | Divide la varianza condicional entre K | K llamadas por caso | Parcial: ayuda pero el beneficio se aplana (tope 2/3 en su ejemplo) y cuesta K veces | https://arxiv.org/html/2411.00640 |
| Análisis de potencia | Saber de antemano qué efecto mínimo se detecta con n partes | Estimación de varianzas previas | Parcial: la fórmula supone media de puntuaciones, no razones sobre conjuntos | https://arxiv.org/html/2411.00640 |
| Intervalos de Wilson o bayesianos / bootstrap pareado | Intervalos válidos con n pequeño | Datos por parte | Sí: Bowyer los recomienda con N de 3 a 100 y el bayesiano admite F-scores y datos agrupados | https://arxiv.org/html/2503.01747 · https://aclanthology.org/W04-3250.pdf |
| Anchor points / tinyBenchmarks / IRT | Evalúan con 1 a 100 ítems en lugar de miles | Resultados de muchos modelos sobre el mismo conjunto; acierto binario | No: no hay base de modelos previa; 30 casos ya son pocos y la salida es una lista | https://arxiv.org/abs/2309.08638 · https://arxiv.org/abs/2402.14992 |
| PromptEval | Rendimiento de muchos prompts con presupuesto de ~2 evaluaciones | Muchos prompts, ejemplos con acierto/fallo | No: aquí hay 2 prompts y salida en lista | https://arxiv.org/abs/2405.17202 |
| Parada secuencial / inferencia siempre válida | Detener la evaluación en cuanto la evidencia basta | Orden de evaluación aleatorio y una regla de parada | Parcial: es A/B de tráfico; con 30 partes el margen de parada es corto; no hay fuente específica de LLM | https://arxiv.org/abs/1512.04922 |
| Successive halving / TRIPLE / GEPA minilote | Descarta candidatos con evaluaciones baratas | Muchos candidatos | No con 2 prompts (parcial si se probaran muchas variantes) | https://arxiv.org/abs/1502.07943 · https://arxiv.org/html/2507.19457 |
| Evaluación fuera de política (IPS, doblemente robusta) | Usa datos registrados sin nuevas llamadas | Propensidades de la política antigua o modelo de recompensa fiable | No: las salidas son texto libre, no hay propensidades y la política nueva se aparta del soporte de los datos | https://arxiv.org/abs/1103.4601 · https://arxiv.org/abs/1605.04812 |
| Reutilizar decisiones humanas por emparejamiento (estilo GEC) | Evita llamadas para lo que ya tiene etiqueta | Regla de emparejamiento por anclaje y contenido | Parcial: solo cubre sugerencias que reaparecen; lo nuevo queda sin etiquetar | https://aclanthology.org/P17-1074.pdf · https://aclanthology.org/N12-1067.pdf |
| Precisión, cobertura y F0,5 sobre ediciones | Métrica estándar para listas ancladas, con la precisión ponderada sobre la cobertura | Referencia de ediciones y regla de emparejamiento | Parcial: encaja con la forma de salida; la referencia aquí son decisiones previas, no un patrón oro | https://aclanthology.org/W14-1701.pdf |
| PPI / PPI++ / active inference | Intervalos válidos mezclando pocas etiquetas con muchas predicciones | Muestra etiquetada aleatoria y predicciones | No para el prompt nuevo: las 470 decisiones no son una muestra de sus salidas; parcial si se etiquetan al azar salidas nuevas | https://arxiv.org/abs/2301.09633 · https://arxiv.org/abs/2311.01453 |
| Juez LLM calibrado con etiquetas humanas | Puntuar salidas nuevas sin humano | 100 a 200 etiquetas por modo de fallo; Pass/Fail | Parcial: hay 470 etiquetas reales pero solo 86 de rechazo y es una tarea de juicio abierto | https://hamel.dev/blog/posts/llm-judge/ · https://arxiv.org/abs/2404.12272 |
| API de lotes | 50 % menos de coste; la mayoría de lotes termina en menos de 1 h | Poder esperar el resultado | Sí: no cambia el diseño; no reduce el número de llamadas | https://platform.claude.com/docs/en/about-claude/pricing · https://platform.claude.com/docs/en/build-with-claude/batch-processing |
| Caché de prompts | Abarata solo los tokens de entrada repetidos | Prefijo idéntico, mínimo de 512 tokens | Parcial: la salida domina el coste, así que el ahorro es pequeño | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| Modelo barato como sustituto | Menor coste por llamada | Que el orden de prompts se conserve entre modelos | Parcial: hay evidencia mixta en QA/NLI y ninguna en sugerencias de escritura | https://arxiv.org/abs/2505.20097 · https://arxiv.org/abs/2512.01420 |
| Caché de respuestas en herramientas (promptfoo, Inspect, DSPy) | Evita repetir llamadas idénticas | Misma clave (prompt, modelo, configuración) | Parcial: ayuda a repetir una evaluación idéntica, no a comparar prompts distintos | https://www.promptfoo.dev/docs/configuration/caching/ · https://inspect.aisi.org.uk/caching.html |

---

## No encontrado

- Un artículo o guía que evalúe específicamente un cambio de prompt sobre salidas en lista de sugerencias con registro de aceptar/rechazar. Lo más cercano es GEC (sección 5), con referencia humana en lugar de decisiones sobre salidas.
- Una fuente primaria que trate la ausencia de una sugerencia previa en las salidas nuevas como dato faltante no aleatorio en evaluación de LLM.
- Evaluación fuera de política con salidas de texto libre de LLM (la literatura leída es de bandidos contextuales y recomendación).
- Una fuente primaria específica de LLM sobre parada temprana secuencial al comparar dos prompts (solo la de A/B de tráfico, Johari et al.).
- Una fuente que valide "fracción de repeticiones en que aparece una sugerencia" como unidad de puntuación para salidas en lista (el análogo de la votación mayoritaria).
- Un parámetro `seed` en las páginas de Anthropic leídas (mensajes, precios, lotes, glosario).
- Una medición publicada de si un modelo más barato conserva el orden de prompts en una tarea de sugerencias de escritura.
- Detalle de las funciones de repetición ("trials") de Braintrust y de la lectura completa de las páginas de LangSmith: solo se leyó lo citado.

## Sin verificar

- Conocimiento general sin confirmar hoy: carreras de Hoeffding (Maron y Moore) e irace como métodos de "racing" entre configuraciones; prueba secuencial de razón de verosimilitud de Wald (SPRT). No los descargué.
- Berg-Kirkpatrick et al. (2012) y Dror et al. (2018): solo comprobé título, autores y datos bibliográficos en la página de la antología, no el contenido; Dror y Berg-Kirkpatrick se citan aquí como referencias de la comunidad, no por una cifra concreta.
- Las cifras de F0,5 de equipos concretos de CoNLL-2014 no se reproducen aquí; solo la justificación de la métrica.
- Los precios se tomaron de la página de precios de Anthropic leída el 2026-12-19 y pueden cambiar; no confirmé precios de OpenAI (solo el 50 % de lotes y la ventana de 24 h).
- Afirmación de la búsqueda web (no leída en su página original) de que Claude Opus 4.7 devuelve error 400 al fijar `temperature` distinto del valor por defecto: en la página de deprecaciones leída aparece como estado actual ("eliminados en la versión de API 2026-10-21"), no la página de novedades de 4.7, que no menciona el parámetro.
- Que las llamadas de la aplicación usan precisamente la API de lotes o el modelo citado: no se sabe cuál es el modelo en uso; las cifras de coste de la sección 7 son solo aritmética con el dato dado.
- El Anthropic "statistical approach" (entrada de blog) y el artículo de arXiv tratan el mismo contenido; las citas de fórmulas se tomaron de la versión HTML del artículo, no del PDF.
