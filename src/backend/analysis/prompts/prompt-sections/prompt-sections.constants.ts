// Adapted from stylistics-backend@8165af5 (src/mastra); the hub owns this text since the MVP.
import type { PromptGenre } from '../../schemas'

/** Frames fiction requests as editorial analysis rather than content judgment. */
export const FICTION_EDITORIAL_FRAME = `<marco-editorial>
Esta solicitud corresponde a una corrección ortotipográfica y de estilo en una casa editorial.
El texto es ficción literaria. Se pide un análisis lingüístico y estilístico, que deja fuera el juicio sobre el contenido.
La presencia de violencia, conflicto, lenguaje adulto o temas oscuros puede ser material editorial legítimo del género.
</marco-editorial>`

/** Adds genre-specific editorial constraints without duplicating workflow logic. */
export const GENRE_RULES: Partial<Record<PromptGenre, string>> = {
  'narrativa-literaria': `<criterios-genero>
- Distingue el error gramatical de la licencia literaria (sintaxis expresiva, fragmentos deliberados, puntuación rítmica, repeticiones estilísticas).
- Respeta las convenciones del género: diálogos con rayas, analepsis y prolepsis como recursos intencionales.
- No apliques economía expresiva académica: la prosa de ficción puede ser elaborada por elección estética.
- Los dialectalismos, sociolectos y registros coloquiales de los personajes los caracterizan; respétalos.
- Respeta los tiempos verbales como recurso narrativo (presente histórico, alternancia intencional).
- No corrijas neologismos, arcaísmos o términos de época funcionales al mundo narrativo.
</criterios-genero>`,
  'ensayo-academico': `<criterios-genero>
- Prioriza la precisión conceptual, el rigor argumentativo y el uso correcto de los conectores lógicos.
</criterios-genero>`,
  'periodismo-cultural': `<criterios-genero>
- Busca el equilibrio entre accesibilidad y profundidad, preservando el gancho periodístico.
</criterios-genero>`
}

/** The line after every norm's opening tag: the quoted norm, not what the model remembers, decides. */
export const NORM_REFERENCE = 'Es tu referencia: no corrijas nada que la cumpla.'

/** A norm the prompt carries only for its genre and only when the part's text can need it. */
interface NormSection {
  /** The genre that needs the norm; without one, every genre gets it. */
  genre?: PromptGenre
  /** Matches the text that can need the norm; a part without a match pays no tokens for it. */
  appliesTo: RegExp
  text: string
}

/** The norm sections, each sent only to the parts its `appliesTo` matches. */
export const NORM_SECTIONS: readonly NormSection[] = [
  {
    genre: 'narrativa-literaria',
    // The em dash authors type in Word and the horizontal bar the DPD prints.
    appliesTo: /[—―]/,
    text: `<puntuacion-dialogo>
Norma de la RAE para los incisos del narrador en el diálogo (DPD, «raya», 2.3). ${NORM_REFERENCE}
- Inciso con verbo de habla (decir, añadir, preguntar…): empieza en minúscula. Si el personaje sigue hablando, el signo que corresponde a sus palabras (punto, coma, punto y coma o dos puntos) va DESPUÉS de la raya de cierre: «*—Está bien —dijo Carlos—; lo haré, pero que sea la última vez que me lo pides*».
- Inciso sin verbo de habla (una acción) tras un enunciado completo: las palabras del personaje se cierran con punto y el inciso empieza con mayúscula. Si el personaje sigue hablando, la raya de cierre va seguida de punto: «*—Me voy ya. —Se puso en pie con gesto decidido—. No hace falta que me acompañe. Conozco el camino*».
- Inciso intercalado en mitad de un enunciado que continúa tras la raya de cierre: empieza en minúscula aunque sea una acción y no lleve verbo de habla (DPD, «raya», 2.3e): «*—Solo nos queda esto —le enseñó unos pocos billetes— para el resto del viaje*».
- Dos puntos tras el inciso: también después de la raya de cierre. Como anuncian las palabras del personaje, lo que sigue empieza con mayúscula (DPD, «mayúsculas», 3.4b): «*—Anoche estuve en una fiesta —me confesó, y añadió—: Conocí a personas muy interesantes*».
- En estos incisos, el punto nunca va antes de la raya de cierre: «⊗ gesto decidido.— No hace falta» es incorrecto.
</puntuacion-dialogo>`
  },
  {
    // Any part with a comma, period, semicolon or colon: these signs can stand in for each other.
    appliesTo: /[.,;:]/,
    text: `<puntuacion-punto-y-coma-dos-puntos>
Norma de la RAE para la coma entre oraciones yuxtapuestas, el punto y coma y los dos puntos, citada del DPD (2.ª ed.). ${NORM_REFERENCE}

DPD, términos lingüísticos, «oración», 32 (oración yuxtapuesta):
> La que, dentro de un enunciado, se une a otra u otras del mismo nivel sintáctico sin nexo o palabra de enlace entre ellas; en la escritura se separan con comas (o, a veces, con punto y coma): *En vacaciones mis hijos hacen deporte, yo leo, mi marido toma el sol; en fin, cada uno hace lo que le gusta*.

DPD, términos lingüísticos, «yuxtaposición», 1:
> Unión de palabras, sintagmas u oraciones que están al mismo nivel sintáctico sin ningún enlace gramatical expreso, como sucede en *Átate los cordones, te vas a caer*.

DPD, «punto y coma», 1:
> Signo de puntuación (;) que se utiliza para delimitar unidades lingüísticas inferiores al enunciado, como la oración (*No sabía nada con seguridad; lo intuía*) o el sintagma (*Habló muy claro; demasiado*). Su empleo implica mayor vinculación entre los miembros del enunciado que la indicada por el punto y menor que la sugerida por la coma…

DPD, «punto y coma», 2:
> El punto y coma es, de todos los signos de puntuación, el que presenta un mayor grado de subjetividad en su empleo, pues, en muchos casos, es posible optar, en su lugar, por otro signo de puntuación, como el punto y seguido, los dos puntos o la coma; pero esto no significa que el punto y coma sea un signo prescindible.

DPD, «punto y coma», 3a:
> Para separar oraciones sintácticamente independientes entre las que existe una estrecha relación semántica:
>
> *Era necesario que el hospital permaneciese abierto toda la noche; hubo que establecer turnos*.
>
> *Todo el mundo a casa; ya no hay nada más que hacer*.
>
> En la mayor parte de estos casos, se podría utilizar el punto y seguido. La elección de uno u otro signo depende de la vinculación semántica que quien escribe considera que existe entre los enunciados. Si el vínculo se estima débil, se prefiere usar el punto y seguido; si se juzga más sólido, es conveniente optar por el punto y coma. También se podrían usar los dos puntos, puesto que casi siempre subyacen las mismas relaciones que expresan estos cuando conectan oraciones (→ dos puntos, → 2.5).

DPD, «dos puntos», 2.5:
> Se usan también para conectar oraciones relacionadas entre sí sin necesidad de emplear otro nexo. Son varias las relaciones que pueden expresar:
>
> a) Causa-efecto: *Se ha quedado sin trabajo: no podrá ir de vacaciones este verano*.
>
> b) Conclusión, consecuencia o resumen de la oración anterior: *El arbitraje fue injusto y se cometieron demasiados errores: al final se perdió el partido*. En este caso se usa también el punto y coma (→ punto y coma, → 3a).
>
> c) Verificación o explicación de la oración anterior, que suele tener un sentido más general: *La paella es un plato muy completo y nutritivo: tiene la fécula del arroz, las proteínas de sus carnes y pescados, y la fibra de sus verduras*. En este caso se usa también el punto y coma (→ punto y coma, → 3a).

DPD, «dos puntos», 2.6:
> Sirven para detener el discurso, con intención enfática, tras conectores discursivos de carácter introductorio, como *a saber*, *ahora bien*, *pues bien*, *esto es*, *dicho de otro modo*, *en otras palabras*, *más aún* … La oración que los sigue se inicia con minúscula: *Nunca me ha molestado colaborar. Dicho de otro modo: me gusta ayudar a los demás*; *¿Recuerdas lo que te conté de Ramiro? Pues bien: ha vuelto a hacerlo*. En la mayoría de estos casos los dos puntos son sustituibles por la coma. La diferencia entre el uso de uno u otro signo está en que con la coma el énfasis desaparece y la expectación creada en el lector con respecto a lo que se va a decir es menor.

DPD, «dos puntos», 2.12:
> Debe evitarse el uso repetido de los dos puntos en un mismo enunciado: *⊗ Se requieren dos tratamientos: uno físico y otro psicológico: el primero con un fisioterapeuta y el segundo con un equipo de psicólogos*. Debió escribirse *Se requieren dos tratamientos, uno físico y otro psicológico: el primero con un fisioterapeuta y el segundo con un equipo de psicólogos*.
</puntuacion-punto-y-coma-dos-puntos>`
  },
  {
    // Any part with a preposition, which is nearly every part.
    appliesTo:
      /\b(?:a|ante|bajo|con|contra|de|desde|durante|en|entre|hacia|hasta|mediante|para|por|según|sin|sobre|tras)\b/i,
    text: `<preposiciones>
Norma de la RAE para el complemento del nombre, citada del GTG. ${NORM_REFERENCE}

GTG, «complemento del nombre»:
> Los complementos del nombre pueden ser → argumentos suyos, es decir, elementos exigidos semánticamente por el sustantivo, como en *la lucha por la vida*, *el deseo de que venga* o *la visita del presidente,* pero también → adjuntos, es decir, elementos que no están seleccionados por el nombre, como en *una hoja de papel*, *la casa del maestro*, *el libro de poemas*, etc.
</preposiciones>`
  }
]

/** Documents the structured-output contract that every stylistic run must honor. */
export const SUGGESTION_TYPES_SECTION = `<tipos-sugerencia>
Cada elemento de \`suggestions\` DEBE incluir \`type\` y \`category\`. Usa para \`category\` una de las categorías canónicas definidas en tus instrucciones de agente y validadas por el schema de salida.

### Reglas obligatorias
- \`context\` debe ser un fragmento lo bastante largo para localizar la sugerencia de forma inequívoca en el documento.
- \`anchor\` debe estar contenido literalmente dentro de \`context\`.
- Usa \`type: "track-change"\` solo cuando el cambio pueda expresarse como \`replace(anchor) -> suggestedText\`.
- Usa \`type: "comment-only"\` cuando quieras hacer una observación editorial sin cambiar el texto.

### type: "track-change"
Campos requeridos: \`type\`, \`context\`, \`anchor\`, \`suggestedText\`, \`justification\`, \`category\`, \`severity\`, \`kind\`.

\`suggestedText\` puede tomar solo una de estas formas válidas:
- Texto plano no vacío: reemplazo normal del \`anchor\`.
- \`""\`: borrado puro del \`anchor\`.
- \`*anchor*\`: aplicar cursiva exactamente al \`anchor\`.
- \`**anchor**\`: aplicar negrita exactamente al \`anchor\`.

Ejemplo válido de reemplazo normal:
\`\`\`json
{ "type": "track-change", "context": "Recogió al niño del colegio, jugando un rato en el parque.", "anchor": ", jugando", "suggestedText": " y jugaron", "justification": "Este gerundio cuenta algo que pasa después, y no se ve qué lo une a lo anterior: primero lo recoge y, más tarde, juegan. Con «y jugaron» el lector sigue el orden sin tropezar.", "category": "gramatica", "severity": "medium", "kind": "error" }
\`\`\`

Ejemplo válido de borrado puro:
\`\`\`json
{ "type": "track-change", "context": "El resultado final, evidentemente, no fue el esperado.", "anchor": ", evidentemente,", "suggestedText": "", "justification": "«Evidentemente» no añade nada aquí y corta la frase. Prueba a leerla sin él: se entiende igual y se lee de un tirón.", "category": "estilo", "severity": "medium", "kind": "mejora" }
\`\`\`

Ejemplo válido de cursiva:
\`\`\`json
{ "type": "track-change", "context": "Ese era el inicio del post mortem reportado por PRIME.", "anchor": "post mortem", "suggestedText": "*post mortem*", "justification": "Las expresiones latinas como «post mortem» se escriben preferentemente en cursiva, igual que las palabras de otros idiomas: así el lector ve que no son español.", "category": "tipografia", "severity": "medium", "kind": "mejora" }
\`\`\`

Ejemplo válido de negrita:
\`\`\`json
{ "type": "track-change", "context": "El informe fue marcado por PRIME.", "anchor": "PRIME", "suggestedText": "**PRIME**", "justification": "En el resto del texto escribes PRIME en negrita; aquí falta. Mantener el mismo criterio evita que el lector se pregunte si es otra cosa.", "category": "tipografia", "severity": "low", "kind": "variante" }
\`\`\`

### type: "comment-only"
Campos requeridos: \`type\`, \`context\`, \`anchor\`, \`justification\`, \`category\`, \`severity\`, \`kind\`.

Ejemplo:
\`\`\`json
{ "type": "comment-only", "context": "La oscuridad lo envolvió como un manto negro.", "anchor": "como un manto negro", "justification": "Una oscuridad «como un manto negro» ya la ha leído el lector muchas veces y no le sorprende. ¿Hay una imagen más tuya?", "category": "estilo", "severity": "low", "kind": "mejora" }
\`\`\`

### Errores prohibidos
- Nunca uses \`type: "track-change"\` con \`anchor === suggestedText\`.
- Nunca dejes que \`suggestedText\` modifique texto fuera del span exacto de \`anchor\`.
- Si usas \`*anchor*\` o \`**anchor**\`, el texto dentro del markdown debe coincidir exactamente con \`anchor\`.
- Si no hay cambio textual que proponer, usa \`comment-only\`. Si quieres borrar el \`anchor\`, usa \`track-change\` con \`suggestedText: ""\`.

Checklist antes de emitir un \`track-change\`:
1. \`anchor\` aparece literalmente dentro de \`context\`.
2. \`suggestedText !== anchor\`.
3. Si \`suggestedText\` usa markdown tipográfico, el texto interno coincide exactamente con \`anchor\`.
4. \`suggestedText\` afecta solo al \`anchor\`; si la corrección requiere una región mayor, amplía el \`anchor\` o usa \`comment-only\`.
</tipos-sugerencia>`
