import { Button } from '@fluentui/react-components'
import { Attach20Regular } from '@fluentui/react-icons'
import { useId, useRef } from 'react'
import { READABLE_TYPES } from '../image-prepare'
import { useStyles } from './attach-button.constants'
import type { AttachButtonProps } from './attach-button.types'

/** The paperclip: opens the file chooser for pictures, or, when Pi cannot read them, says why it is off. */
export function AttachButton({ access, disabled, onFiles }: AttachButtonProps) {
  const styles = useStyles()
  const reasonId = useId()
  const picker = useRef<HTMLInputElement>(null)
  return (
    <>
      {!access.allowed && (
        <span id={reasonId} className={styles.hidden}>
          {access.reason}
        </span>
      )}
      <input
        ref={picker}
        type="file"
        hidden
        multiple
        accept={READABLE_TYPES.join(',')}
        aria-label="Choose images"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])])
          event.target.value = ''
        }}
      />
      <Button
        appearance="subtle"
        className={styles.attach}
        icon={<Attach20Regular />}
        aria-label="Attach images"
        title={access.allowed ? 'Attach images' : access.reason}
        {...(access.allowed ? {} : { 'aria-describedby': reasonId })}
        disabled={disabled ?? false}
        disabledFocusable={!access.allowed}
        onClick={() => {
          picker.current?.click()
        }}
      />
    </>
  )
}
