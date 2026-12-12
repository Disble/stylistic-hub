/** What the Live/Source switch takes. */
export interface ViewSwitchProps {
  mode: 'live' | 'source'
  onChange: (mode: 'live' | 'source') => void
}
