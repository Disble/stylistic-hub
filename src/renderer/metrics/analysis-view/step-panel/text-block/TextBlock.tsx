import { Button, Tooltip } from '@fluentui/react-components'
import { Checkmark16Regular, Copy16Regular } from '@fluentui/react-icons'
import { useEffect, useRef, useState } from 'react'
import { ButtonGroup } from '../../../../ui/button-group'
import { prettyOf } from '../step-panel.helpers'
import {
  COPIED_FOR_MS,
  COPIED_LABEL,
  COPIED_TOOLTIP,
  COPY_LABEL,
  FIND_ATTRIBUTE,
  FORMATS,
  useStyles
} from './text-block.constants'
import type { TextBlockProps, TextFormat } from './text-block.types'

/**
 * A text a step received or returned, under its title and size: it grows to its whole height, a JSON text can be
 * shown indented or as recorded (indented to start), and the text as shown can be copied.
 */
export function TextBlock({ title, size, text }: TextBlockProps) {
  const styles = useStyles()
  const [format, setFormat] = useState<TextFormat>('pretty')
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const pretty = prettyOf(text)
  const shown = format === 'pretty' && pretty !== undefined ? pretty : text

  const copy = () =>
    navigator.clipboard.writeText(shown).then(
      () => {
        setCopied(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS)
      },
      () => undefined
    )

  return (
    <div className={styles.block}>
      <div className={styles.head}>
        <span className={styles.title}>{title}</span>
        <span className={styles.size} title={size || undefined}>
          {size}
        </span>
        <span className={styles.tools}>
          {pretty !== undefined && (
            <ButtonGroup
              aria-label={`Format of ${title}`}
              size="small"
              options={FORMATS}
              value={format}
              onChange={setFormat}
            />
          )}
          <Tooltip content={COPIED_TOOLTIP} relationship="inaccessible" visible={copied} positioning="above">
            <Button
              size="small"
              appearance="subtle"
              icon={copied ? <Checkmark16Regular /> : <Copy16Regular />}
              onClick={copy}
            >
              {copied ? COPIED_LABEL : COPY_LABEL}
            </Button>
          </Tooltip>
        </span>
      </div>
      <pre className={styles.text} {...{ [FIND_ATTRIBUTE]: '' }}>
        {shown}
      </pre>
    </div>
  )
}
