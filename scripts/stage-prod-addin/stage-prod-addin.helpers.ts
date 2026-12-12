/** Replaces the DefaultValue of the manifest resource `name`, which must be there. */
export function setResource(manifest: string, name: string, value: string): string {
  const residence = name.includes('.')
    ? `<bt:String id="${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`
    : `<${name}`
  const pattern = new RegExp(`${residence} DefaultValue="[^"]*"`)
  if (!pattern.test(manifest)) throw new Error(`The add-in manifest has no ${name}`)
  return manifest.replace(pattern, (match) =>
    match.replace(/DefaultValue="[^"]*"/, `DefaultValue="${value}"`)
  )
}
