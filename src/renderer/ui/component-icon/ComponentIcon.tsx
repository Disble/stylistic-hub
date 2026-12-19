import { PuzzlePiece24Regular, Server24Regular } from '@fluentui/react-icons'
import logo from '../../assets/logo.png'
import obsidian from '../../assets/brands/obsidian.svg'
import word from '../../assets/brands/word.svg'
import { useStyles } from './component-icon.constants'
import type { ComponentIconProps } from './component-icon.types'

/**
 * What a component is, at a glance, on the same tile everywhere: the app's own logo for the hub, the product's logo
 * for a module that lives in Word or Obsidian, and a drawn icon for the server or a module the hub does not know.
 */
export function ComponentIcon({ of }: ComponentIconProps) {
  const styles = useStyles()
  return (
    <span aria-hidden className={styles.tile}>
      {of === 'server' && <Server24Regular className={styles.server} />}
      {of === 'hub' && <img src={logo} alt="" className={styles.logo} />}
      {of === 'word' && <img src={word} alt="" className={styles.logo} />}
      {of === 'obsidian' && <img src={obsidian} alt="" className={styles.logo} />}
      {of === 'module' && <PuzzlePiece24Regular className={styles.module} />}
    </span>
  )
}
