/** Builds the prompt that asks the profile agent to revise the profile open in the editor as the user asks. */
export function buildProfileProposalPrompt(input: {
  documentKey: string
  markdown: string
  request: string
}): string {
  return `<contrato>
El autor está editando a mano el perfil documental con id \`${input.documentKey}\` y te pide un cambio en sus propias palabras.
Aplica estrictamente tu protocolo canónico sobre el markdown provisto, que es el texto que el autor tiene abierto en el editor (puede diferir de lo guardado).
Aplica solo lo que la petición pide: no reordenes, no compactes, no reescribas ni agregues nada que el autor no haya pedido, y conserva el resto del markdown tal cual.
Si la petición no pide ningún cambio (por ejemplo, que le expliques una regla), devuelve el markdown exactamente igual y responde la pregunta en el resumen.
Si el perfil es la plantilla vacía y el autor describe cómo escribe, redacta las primeras reglas bajo las secciones que correspondan, sin inventar más allá de lo que describe.
Preserva la estructura canónica completa de \`## PATRONES VIVOS\`: \`### Ortografía\`, \`### Gramática\`, \`### Puntuación\`, \`### Tipografía\`, \`### Léxico\`, \`### Estilo\`, aunque alguna subsección no tenga viñetas.
Escribe el resumen en el idioma de la petición del autor.
</contrato>

<perfil>
Perfil abierto en el editor:
~~~markdown
${input.markdown}
~~~
</perfil>

<peticion>
${input.request}
</peticion>

<respuesta-final>
Devuelve el documento markdown completo, con el cambio pedido ya aplicado, y un resumen breve de lo que cambiaste o, si no cambiaste nada, la respuesta a la petición.
</respuesta-final>`
}
