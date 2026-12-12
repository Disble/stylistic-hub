import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger
} from '@fluentui/react-components'
import { Dismiss20Regular } from '@fluentui/react-icons'
import { useStyles } from './image-viewer.constants'
import type { ImageViewerProps } from './image-viewer.types'

/** A picture shown large over the screen; Esc, the close button or a click outside it closes it. */
export function ImageViewer({ image, onClose }: ImageViewerProps) {
  const styles = useStyles()
  return (
    <Dialog
      open={image !== undefined}
      surfaceMotion={null}
      onOpenChange={(_event, data) => !data.open && onClose()}
    >
      <DialogSurface className={styles.surface} backdropMotion={null}>
        <DialogBody className={styles.body}>
          <DialogTitle
            className={styles.title}
            action={
              <DialogTrigger action="close">
                <Button appearance="subtle" aria-label="Close" icon={<Dismiss20Regular />} />
              </DialogTrigger>
            }
          >
            {image?.name}
          </DialogTitle>
          <DialogContent className={styles.content}>
            {image && (
              <img
                className={styles.image}
                alt={image.name}
                src={`data:${image.mimeType};base64,${image.data}`}
              />
            )}
          </DialogContent>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}
