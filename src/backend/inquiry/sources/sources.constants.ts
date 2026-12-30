/** The name of the specialist search tool. */
export const SEARCH_TOOL_NAME = 'search_rae'

/** The name of the specialist read-entry tool. */
export const ENTRY_TOOL_NAME = 'read_rae_entry'

/** What the model is told the search tool does. */
export const SEARCH_TOOL_DESCRIPTION =
  'Busca rutas y entradas de la RAE para una duda normativa. Devuelve candidatos numerados y la siguiente consulta sugerida cuando la hay.'

/** What the model is told the read-entry tool does. */
export const ENTRY_TOOL_DESCRIPTION =
  'Lee una entrada del Diccionario panhispánico de dudas (DPD) de la RAE por su término exacto. Devuelve el texto de la entrada y su número de fuente.'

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
