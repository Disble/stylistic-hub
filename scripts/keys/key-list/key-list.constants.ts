/** How long a key list stays valid: re-signed every year, a month of margin for a late ceremony. */
export const VALID_MONTHS = 13

/** Where each online key's secret goes: repository, secret name, and the key list entry it becomes. */
export const ONLINE_KEYS = [
  { repo: 'Disble/stylistic-hub', secret: 'STYLISTIC_CATALOG_KEY', role: 'catalog' },
  {
    repo: 'Disble/stylistic-hub',
    secret: 'STYLISTIC_COMPONENT_KEY',
    role: 'component',
    scope: 'stylistic-hub'
  },
  {
    repo: 'Disble/stylistic-addon',
    secret: 'STYLISTIC_COMPONENT_KEY',
    role: 'component',
    scope: 'stylistic-addon'
  },
  {
    repo: 'Disble/stylistic-addon-legacy',
    secret: 'STYLISTIC_COMPONENT_KEY',
    role: 'component',
    scope: 'stylistic-addon-legacy'
  },
  {
    repo: 'Disble/stylistic-modules',
    secret: 'STYLISTIC_COMPONENT_KEY',
    role: 'component',
    scope: 'stylistic-modules'
  }
] as const
