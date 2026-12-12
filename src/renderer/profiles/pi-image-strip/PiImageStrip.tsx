import { Button } from '@fluentui/react-components'
import { Dismiss12Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import type { PiImage } from '../image-prepare'
import { ImageViewer } from '../image-viewer'
import { useStyles } from './pi-image-strip.constants'
import type { PiImageStripProps } from './pi-image-strip.types'

/** The pictures of a message as thumbnails; clicking one opens it large, and with `onRemove` each can be taken off. */
export function PiImageStrip({ images, size, onRemove }: PiImageStripProps) {
  const styles = useStyles()
  const [open, setOpen] = useState<PiImage>()
  if (images.length === 0) return null
  return (
    <>
      <ul className={styles.strip} aria-label="Attached images">
        {images.map((image) => (
          <li key={image.id} className={size === 'large' ? styles.large : styles.small}>
            <button
              type="button"
              className={styles.open}
              aria-label={`View ${image.name}`}
              onClick={() => setOpen(image)}
            >
              <img className={styles.thumb} alt="" src={`data:${image.mimeType};base64,${image.data}`} />
            </button>
            {onRemove && (
              <Button
                size="small"
                shape="circular"
                className={styles.remove}
                icon={<Dismiss12Regular />}
                aria-label={`Remove ${image.name}`}
                onClick={() => onRemove(image.id)}
              />
            )}
          </li>
        ))}
      </ul>
      <ImageViewer image={open} onClose={() => setOpen(undefined)} />
    </>
  )
}
