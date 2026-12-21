# Evaluación de cambios en el flujo de corrección (propuesta)

**El plan en una frase:** se parte de una sugerencia que falló en un análisis guardado, se ve por qué falló, se cambia el flujo, y se reproduce la parte del texto donde estaba para ver dos cosas: si ese fallo se arregló y qué más se movió alrededor.

Es el paso 3 del plan de observabilidad (`reports/Arquitectura de observabilidad del hub (propuesta).md`). Nada está implementado ni autorizado para implementar.

**Estado.** Sexta versión, del 19 de diciembre de 2026, con dos rondas de corrección. El modelo y el caso de uso son del usuario. La versión 5 no pasó la revisión de dos jueces por tres fallos graves, corregidos aquí: el «antes» engañaba, la regla para reutilizar pasos era incorrecta y la reproducción escribía sobre los datos reales. Esta versión no ha pasado revisión.

## Para quién es

Para la persona que mantiene el hub y decide si un cambio se queda. El usuario añade que otro desarrollador como él también podría usarlo.

- **Es autor, no estadístico.** Tiene que entender el resultado a la primera, viendo el texto y las sugerencias.
- **Paga el modelo de su suscripción.** Dos lanzamientos por prueba son aceptables; seis no.
- **No valida sugerencias a mano.** Su criterio ya está en lo que aceptó y rechazó en Word.

## El caso de uso real

Lo describe el usuario, con la revisión del error de la raya como ejemplo:

1. **Se arregla un problema a la vez.** No se revisaron todas las sugerencias de aquel análisis: solo la que falló.
2. **Se mira por qué falló** y se edita el prompt.
3. **El cambio no puede afectar a una sola sugerencia.** «Siempre va a afectar a todas. Es literalmente como un sistema de teoría del caos.» Por eso hay que volver a analizar.

La consecuencia para el diseño: la herramienta empieza en la sugerencia que falló, no en un informe de un análisis completo. Volver a analizar es la comprobación de que el arreglo no rompió lo demás, no el punto de partida.

## Qué pidió el usuario

| # | Sus palabras | Cómo se atiende |
|---|---|---|
| E1 | «Lo que quiero asegurarme es que no empeoremos las mediciones actuales» | Se compara lo guardado con lo nuevo |
| E2 | Guardar todo el flujo fue la idea de la observabilidad; «queremos ejecutar de nuevo el workflow con los cambios», no desde Word ni desde el complemento | El caso de prueba es una ejecución guardada |
| E3 | «Estamos reutilizando el mismo profile porque es parte del workflow que se está guardando y solo las steps que estamos cambiando van a modificar lo que va a ser el output» | Se reutiliza lo guardado y se ejecuta solo lo que cambia |
| E4 | «Estamos evaluando inputs y outputs» | Se ven la entrada y la salida del paso que falló |
| E5 | El estándar es el de Mastra: datasets y experiments | Mismos conceptos |
| E6 | Si sale peor «y sobre todo no se ha cumplido el objetivo principal de ese cambio [...] está peor que antes» | El objetivo es el fallo del que se parte |
| E7 | Dos lanzamientos por prueba son aceptables; seis, no | Un lanzamiento por prueba, sobre una parte del texto |
| E8 | Cambios así se repetirán: añadir un paso, cambiar un prompt, combinar o quitar pasos | La regla de reutilización no depende de qué pasos haya |
| E9 | «No podemos hacer esto en comandos de terminal y esperar que se entienda bien a la primera. Hay que hacer una UI» | Pantallas |
| E10 | «Originalmente no pensé que esto sería determinístico» | No se promete una medición fina |
| E11 | «Se trata de solucionar un problema a la vez»; hay que «tener presente el caso de uso real al momento de plantear cada una de las pantallas» | El recorrido empieza en una sugerencia |

## El modelo

| Concepto de Mastra | En el hub |
|---|---|
| Dataset | Los análisis guardados, con la entrada y la salida de cada paso y las decisiones del autor |
| Experiment | Reproducir una parte de uno de esos análisis con el flujo cambiado |
| Comparación | Lo guardado frente a lo nuevo, sin llamar al modelo |

- **No pasa por Word, ni por el complemento, ni por las pantallas de configuración.**
- **El perfil no se toca.** Su actualización es un flujo aparte, que una reproducción no ejecuta.

## El recorrido

```mermaid
flowchart LR
  A["1. Encontrar<br/>la sugerencia que falló"] --> B["2. Ver por qué<br/>paso, entrada y salida"]
  B --> C["3. Marcarla<br/>como objetivo"]
  C --> D["4. Cambiar el flujo<br/>y reproducir la parte"]
  D --> E["5. Resultado:<br/>¿se arregló? ¿qué más se movió?"]
```

| Paso | Qué hace la persona | Qué ve |
|---|---|---|
| 1. Encontrar | Abre un análisis guardado y busca la sugerencia que falló | El texto con sus sugerencias marcadas como en Word, y lo que decidió sobre cada una |
| 2. Ver por qué | Selecciona la sugerencia | Qué paso la produjo, qué recibió ese paso y qué respondió, con su modelo y su versión de prompt |
| 3. Marcar el objetivo | Dice qué debería pasar en ese punto | El punto vigilado, de unos pocos caracteres, y la expectativa: «ninguna sugerencia toca este punto» o «alguna sugerencia lo toca» |
| 4. Reproducir | Cambia el flujo, con su agente, y lanza | Qué pasos se reutilizan y cuáles se ejecutan, lo que costará, y el avance |
| 5. Leer el resultado | Mira el resultado | Arriba, si el punto se arregló. Debajo, lo que se movió en el resto de la parte |

- **El objetivo también puede ser una sugerencia que faltó.** Se marca el punto del texto donde debió haber una.
- **La norma que respalda el objetivo** se comprueba con `dlexa`, como en la revisión de la raya (DPD, «raya» 2.3 y 2.3e).
- **La unidad de una prueba es la parte del texto donde está el fallo,** no el documento. Una parte tiene unos 5.800 caracteres.

## Qué se compara

### El objetivo

Es el fallo del que se parte, y su «antes» ya está guardado: es lo que hizo el flujo en el análisis real. No hace falta ejecutar nada para tenerlo.

El resultado dice, para ese punto: qué pasó antes, qué pasa ahora y si coincide con lo esperado.

**Límite, en los dos sentidos:** es una sola ejecución y el modelo varía. Un fallo que no se repite puede volver otra vez. Y puede no repetirse sin que el cambio haya hecho nada: entre dos lanzamientos iguales, una parte de las sugerencias ya cambia de sitio o desaparece. Con qué frecuencia pasa eso en un punto concreto no está medido.

La sugerencia del objetivo no entra en las cuentas del resto de la parte, para no contarla dos veces.

### Lo que se movió alrededor

Sobre el resto de la parte, sin sumar ni promediar. Una media premiaría al cambio que propone menos.

| Cuenta | Qué cuenta |
|---|---|
| Aceptadas perdidas | De las que el autor aceptó, cuántas ya no se proponen |
| Rechazadas repetidas | De las que rechazó, cuántas se vuelven a proponer |
| Mismo reemplazo | De las aceptadas que se conservan, cuántas proponen la misma corrección |
| Total y nuevas | Cuántas hay ahora, cuántas había, y cuántas no vio nunca el autor; las nuevas se listan sin nota |
| Tokens y coste | Lo que gastó cada paso ejecutado |

Las sugerencias nuevas se emparejan una a una con las del autor por el fragmento de texto que tocan, con `anchorSpan` (`src/backend/analysis/placement/placement.helpers.ts`).

### Por qué no hay columna «antes» en las aceptadas perdidas

El análisis guardado contiene, por definición, todas las sugerencias que el autor aceptó y todas las que rechazó. Su «antes» sería siempre 0 perdidas y todas las rechazadas presentes. Compararlo con el «después» haría pasar la variación normal del modelo por un efecto del cambio.

En su lugar, cada cuenta se muestra junto a lo que se pierde normalmente sin cambiar nada:

- **Lo medido.** El mismo prompt, lanzado tres veces sobre 3 partes con 53 aceptadas y 16 rechazadas, perdió 9, 10 y 9 aceptadas (del 17 al 19 %) y repitió 9, 8 y 9 rechazadas.
- **En una parte,** con unas 18 aceptadas, eso son unas 3 perdidas, y dos lanzamientos iguales se diferenciaron en hasta 2.
- **Alcance de la medida:** solo el paso de corrección, tres partes, un modelo.

### Las etiquetas

Las pone el código por reglas fijas. Los umbrales son propuesta del redactor y son provisionales: la variación de una parte sola no está medida, solo la de tres partes juntas y dos pares de lanzamientos.

| Aceptadas perdidas | En una parte con 18 aceptadas | Etiqueta |
|---|---|---|
| Lo que puede perder el flujo sin cambiar | Hasta 5 | Dentro de lo normal |
| Algo más | 6 | Dudoso |
| El doble de lo normal o más | 7 o más | Empeoramiento claro |

Con menos de 15 sugerencias aceptadas en la parte no se pone etiqueta: una o dos perdidas por azar cambian el resultado, y se avisa de que hay muy pocas decisiones.

### El veredicto

| El punto del objetivo | Aceptadas perdidas | Frase que muestra la pantalla |
|---|---|---|
| No se repitió el fallo | Dentro de lo normal | El fallo no se repitió en esta ejecución y no se ve un daño claro en el resto |
| No se repitió el fallo | Dudoso | El fallo no se repitió en esta ejecución; el resto perdió algo más de lo normal |
| No se repitió el fallo | Empeoramiento claro | El fallo no se repitió en esta ejecución, pero se rompió otra cosa |
| Se repitió | Dentro de lo normal o dudoso | El cambio no arregló el punto |
| Se repitió | Empeoramiento claro | Está peor que antes |

### Los avisos

- El modelo de un paso es distinto del que se usó en el análisis guardado.
- La parte tiene muy pocas decisiones del autor.
- Pie fijo: qué no puede ver esta prueba.

## Arquitectura

| Pieza | Qué hace | Qué existe hoy |
|---|---|---|
| Registro de observabilidad | Guarda de cada paso el nombre, el modelo, la versión de prompt, los tokens, el coste, la entrada y la salida; y las sugerencias y decisiones | Hecho en `feature/observability-capture`, sin fusionar |
| Reproducción | Ejecuta el código real del flujo sobre una parte, reutilizando lo guardado según la regla de abajo | El flujo es código con pasos con nombre (`src/backend/analysis/analysis-workflow/analysis-workflow.ts`). Falta el modo que lee del registro |
| Comparación | Código puro: lo guardado, lo nuevo y las decisiones del autor entran; las cuentas y el veredicto salen | No existe |
| Consulta | Lista análisis guardados, sus sugerencias y las pruebas hechas | La capa de consulta de la observabilidad está en curso |
| Pantallas | El recorrido descrito arriba | No existen |

### Cuándo se reutiliza un paso

El nombre del paso no basta. Si se quita el paso de preferencias, el de corrección conserva su nombre, pero su salida guardada se calculó con un texto que ya no recibe.

- **Todo lo que el flujo leyó de fuera el día del análisis sale del registro:** el texto, el género, el perfil y las instrucciones de corrección. Nada se vuelve a leer del hub de hoy. Así el perfil es el mismo aunque después se haya actualizado, que es lo que pide E3.
- **Un paso se ejecuta solo en dos casos:** es un paso cambiado, o su entrada ya no es igual a la guardada porque un paso anterior dio otra salida.
- **Todo lo demás devuelve su salida guardada,** tenga modelo o no.
- **Qué paso está cambiado.** Un paso con modelo se marca solo, cuando su versión de prompt o su modelo no coinciden con los guardados. Un paso sin modelo, como la revisión rápida, no tiene versión: lo marca quien prueba.
- **La entrada de un paso** es todo lo que usa para producir su salida. Para un paso con modelo, el texto completo que se envía al modelo.

La pantalla muestra antes de lanzar qué pasos están cambiados. Los que se ejecutan por tener otra entrada solo se conocen al llegar a ellos, así que antes de lanzar son una previsión.

| Cambio | Qué ocurre |
|---|---|
| Cambiar el prompt de un paso | Ese paso se ejecuta. Los posteriores se ejecutan si su entrada cambia |
| Cambiar la salida de la revisión rápida | Quien prueba la marca como cambiada y se ejecuta. El paso de preferencias no la lee, así que se reutiliza. El de corrección sí la lee, así que se ejecuta |
| Quitar un paso | Los pasos que recibían su salida tienen otra entrada, así que se ejecutan |
| Añadir o combinar pasos | El paso nuevo no tiene nada guardado, así que se ejecuta |

**Límite:** si quien prueba no marca un paso sin modelo que cambió, ese paso devuelve lo guardado y la prueba no mide el cambio.

### La reproducción no toca los datos reales

El flujo real escribe en el análisis del autor: el paso inicial marca el fragmento como empezado, la revisión rápida escribe el avance y el paso de guardado sustituye las sugerencias (`analysis-workflow.ts:77-78`, `88`, `118-126`). Una reproducción con los identificadores originales cambiaría lo que el autor ve en Word.

Cómo se evita, como diseño todavía sin probar:

- **La reproducción no usa el motor de flujos duraderos.** Llama al mismo código del flujo y le pasa su propio objeto de pasos, que devuelve lo guardado o ejecuta según la regla anterior. Sin ese motor no hay reintento automático ni reanudación al reiniciar el hub, así que nada se paga dos veces.
- **El flujo recibe almacenes de usar y tirar** en lugar de los del hub, como ya hace el arnés de pruebas. Lo que el paso inicial, el avance y el guardado escriben se queda ahí y no llega a la base de datos.
- **Los resultados van solo al registro de observabilidad, marcados como prueba.** Todo lo que lee el registro excluye las pruebas: métricas de uso, costes, cuentas de sugerencias y de decisiones.
- **Si un paso con modelo falla,** la prueba se detiene y muestra el error. Reintentar es una decisión de la persona, porque se paga.

### Las instrucciones de corrección

El paso de corrección vuelve a leer las instrucciones de corrección actuales (`analysis-workflow.ts:108-114`), y el paso que carga el perfil lee el perfil actual (`analysis-workflow.ts:80-83`). En un análisis antiguo, eso cambiaría pasos que nadie tocó. Por la regla de reutilización, la reproducción usa los de aquel día.

### Coste

Un lanzamiento por prueba, sobre una parte y solo con los pasos que se ejecutan. En el único análisis real medido, una parte de 5.800 caracteres costó 0,04 USD el paso de preferencias y 0,09 USD el de corrección. El usuario estima 0,18 USD por iteración del flujo.

## Dónde viven las pantallas

Decisión del usuario, 19 de diciembre de 2026: dentro del hub, apagadas por defecto, y se encienden con un interruptor en los ajustes.

- **Nombre de la sección de ajustes.** «Desarrollador» o «modo desarrollo», a petición del usuario. En la interfaz del hub, que está en inglés, sería «Developer». Tiene dos interruptores: métricas, y datasets y experimentos.
- **Por qué dentro del hub.** La lógica tiene que estar en el servidor de todos modos, porque ejecuta el código real del flujo. Un módulo aparte solo llevaría las pantallas, y habría que publicarlo, versionarlo y mantenerlo.
- **Por qué apagadas.** El usuario calcula que menos del 1 % de quienes usan el hub para corregir las usaría.
- **También en la versión instalada.** El usuario prevé que muchas pruebas se harán ahí y no en modo de desarrollo.
- **Las métricas van aparte.** Tienen su propio interruptor, porque a un usuario normal sí pueden servirle, por ejemplo para ver cuánto consume.
- **Esto sustituye** a la decisión anterior de que las evaluaciones no tuvieran pantalla en el hub.

Se descartó un módulo del catálogo: el usuario lo consideró y lo ve como el mismo resultado con más mantenimiento.

## Qué se ve y qué no

- **Se ve:** si el punto del que se partió se arregló en esta ejecución, y si el cambio rompió algo de forma evidente en la misma parte.
- **No se ve:** un empeoramiento pequeño; si las sugerencias nuevas son buenas; el efecto en otras partes u otros documentos.
- **Los rechazos informan poco:** son pocos y más de la mitad ya vuelve sin cambiar nada.

## Piezas sin petición expresa

Son ideas del redactor. Ninguna entra sin que el usuario la pida.

| Pieza | Para qué serviría |
|---|---|
| Historial de pruebas | Reabrir una prueba anterior sin gastar |
| Guardar los objetivos resueltos | Vigilar en cada prueba nueva los fallos ya arreglados |
| Párrafos escritos a mano | Comprobar que la regla no salta donde no debe. No tienen nada guardado, así que ejecutan el flujo entero |
| Comando para el agente | Que el agente lea los mismos datos sin la pantalla |
| Probar varias partes a la vez | Ver el efecto más allá de la parte del fallo, con un coste por parte |

## Fuera del plan

| Pieza | Motivo |
|---|---|
| Relanzar análisis a través del hub o del complemento | No es lo pedido |
| Repetir lanzamientos para medir la variación | No cabe en el presupuesto |
| Media o nota única | Premia proponer menos |
| Modelo juez y lista de revisión humana | Decisión del usuario |

## Decisiones abiertas

- **Orden respecto a la observabilidad.** Esta propuesta depende de la captura y de la consulta, que aún no están en `dev`.

## Sin verificar

- **Que el registro guarde la entrada completa de cada paso,** incluidos el perfil y las instrucciones de corrección de aquel día, y la salida de los pasos sin modelo. Toda la regla de reutilización depende de eso. No se ha comprobado en el esquema de la captura; si falta algo, hay que añadirlo a la captura.
- **Que el flujo pueda ejecutarse fuera del motor duradero y con almacenes de usar y tirar.** El arnés de pruebas ya monta el flujo real con otros almacenes (`src/backend/adapters/http/api-v1/__tests__/harness.ts`), pero no se ha probado para esto.
- **Casi no hay datos.** Hoy un solo análisis tiene todos los pasos guardados. Las 470 decisiones antiguas no sirven, porque a sus análisis les faltan los pasos. Los datos crecen con cada análisis real hecho tras fusionar la captura.
- **Los umbrales.** Salen de tres partes y del paso de corrección solo; la variación del flujo completo no está medida.
- **Las decisiones guardadas son del flujo que las produjo.** Un cambio que se comporta distinto a propósito puede contar como pérdida.
- **El primer cambio real** que se quiere probar es uno en la salida de LanguageTool; el usuario lo detallará cuando esto exista.
