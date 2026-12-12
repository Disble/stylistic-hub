import { Button, mergeClasses, ToggleButton } from '@fluentui/react-components'
import { Checkmark16Regular } from '@fluentui/react-icons'
import { DocumentPicker } from '../document-picker'
import { useStyles } from './workspace-header.constants'
import type { WorkspaceHeaderProps } from './workspace-header.types'

/** The top of the workspace: the title and document picker, the Live/Source switch, the save state and Revert and Save. */
export function WorkspaceHeader({
  picker,
  mode,
  onModeChange,
  status,
  onRevert,
  onSave
}: WorkspaceHeaderProps) {
  const styles = useStyles()
  return (
    <div className={styles.header}>
      <div className={styles.headerGroup}>
        <h1 className={styles.title}>Profiles</h1>
        <DocumentPicker {...picker} />
      </div>
      <div className={mergeClasses(styles.headerGroup, styles.actions)}>
        <div role="group" aria-label="Editor view" className={styles.viewToggle}>
          <ToggleButton size="small" checked={mode === 'live'} onClick={() => onModeChange('live')}>
            Live
          </ToggleButton>
          <ToggleButton size="small" checked={mode === 'source'} onClick={() => onModeChange('source')}>
            Source
          </ToggleButton>
        </div>
        {status.dirty && (
          <span className={mergeClasses(styles.status, styles.unsaved)}>
            <span aria-hidden className={styles.dot} />
            Unsaved changes
          </span>
        )}
        {status.saved && (
          <span className={mergeClasses(styles.status, styles.savedNote)}>
            <Checkmark16Regular aria-hidden />
            Saved · used by the next analysis
          </span>
        )}
        {status.dirty && <Button onClick={onRevert}>Revert</Button>}
        <Button
          appearance="primary"
          disabled={!status.dirty || status.saving || status.merging}
          onClick={onSave}
        >
          Save
        </Button>
      </div>
    </div>
  )
}
