/** The name of the specialist search tool. */
export const SEARCH_TOOL_NAME = 'search_rae'

/** The name of the specialist read-entry tool. */
export const ENTRY_TOOL_NAME = 'read_rae_entry'

/** What the model is told the search tool does. */
export const SEARCH_TOOL_DESCRIPTION =
  'Busca primero en la RAE rutas y entradas para una duda normativa. Devuelve candidatos numerados y, cuando lo hay, su `nextLookup`. Elige el candidato que coincide con la duda y ábrelo con `read_rae_entry` usando la sección y el término o slug exactos de su `nextLookup`, nunca un slug adivinado. Si el `nextLookup` es `dlexa search …`, vuelve a buscar con `search_rae`.'

/** What the model is told the read-entry tool does. */
export const ENTRY_TOOL_DESCRIPTION =
  'Abre una entrada de la RAE por su sección y su término o slug exactos; si omites `section`, se usa `dpd`. `dpd` es el Diccionario panhispánico de dudas, para dudas de uso; `gtg` es el Glosario de términos gramaticales, para definiciones de términos gramaticales; `espanol-al-dia` (Español al día), `duda-linguistica` (Duda lingüística) y `noticia` (Noticia) son artículos de la RAE que se abren por su slug. Busca primero con `search_rae` y elige el candidato que coincide con la duda; luego abre la entrada que respalda la respuesta con esta herramienta, usando la sección y el término o slug exactos de su `nextLookup`, nunca un slug adivinado: con `nextLookup: "dlexa gtg sujeto-tácito"`, llama con `section: "gtg"` y `query: "sujeto-tácito"`. Puedes abrir `dpd` o `gtg` directamente cuando conoces el término exacto. Si la lectura no encuentra nada, sigue el `nextLookup` que devuelve; si es `dlexa search …`, usa `search_rae`. Devuelve el texto de la entrada y su número de fuente.'

/** The name of the open-web search tool. */
export const WEB_SEARCH_TOOL_NAME = 'search_web'

/** What the model is told the web search tool does. */
export const WEB_SEARCH_TOOL_DESCRIPTION =
  'Busca en la web abierta una duda editorial general. Devuelve resultados numerados con su título y un extracto; la consulta debe ser general y breve. Escribe la consulta en español y busca fuentes concebidas para escribir en español, no manuales en inglés ni sus traducciones.'

/** Most characters a RAE query may have. */
export const RAE_QUERY_MAX_LENGTH = 300

/** Most characters a web query may have, so the model never copies long passages of the author's text into it. */
export const WEB_QUERY_MAX_LENGTH = RAE_QUERY_MAX_LENGTH

/** Most web searches one question may make; RAE lookups are not limited. */
export const WEB_SEARCH_LIMIT = 3

/** The message a web search blocked by the question's limit throws for the model. */
export const WEB_SEARCH_LIMIT_MESSAGE =
  'Se alcanzó el límite de búsquedas web de esta pregunta. Responde con lo que ya tienes.'
