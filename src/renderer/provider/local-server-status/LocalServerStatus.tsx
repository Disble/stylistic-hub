import { Badge, Spinner, Text } from '@fluentui/react-components'
import { useEffect, useState } from 'react'
import { useStyles } from './local-server-status.constants'
import type { LocalCheck, LocalServerStatusProps } from './local-server-status.types'

/** The connected server's address and models, and whether it answers now. */
export function LocalServerStatus({ local }: LocalServerStatusProps) {
  const styles = useStyles()
  const [check, setCheck] = useState<LocalCheck | undefined>()
  const { baseUrl, models } = local

  // The saved server may be off now, so its state comes from asking it, not from having been connected once.
  useEffect(() => {
    let live = true
    void window.hub.provider.checkLocal().then((problem) => live && setCheck({ problem }))
    return () => {
      live = false
      setCheck(undefined)
    }
  }, [baseUrl])

  const count = models.length === 1 ? '1 model' : `${models.length} models`
  return (
    <>
      <div className={styles.head}>
        <Text size={200} font="monospace" className={styles.address}>
          {`${baseUrl} · ${count}`}
        </Text>
        {check ? (
          <Badge appearance="tint" color={check.problem ? 'danger' : 'success'}>
            {check.problem ? 'Not responding' : 'Connected'}
          </Badge>
        ) : (
          <Spinner size="tiny" aria-label="Checking the server" />
        )}
      </div>
      {check?.problem && <Text size={200}>{check.problem}</Text>}
    </>
  )
}
