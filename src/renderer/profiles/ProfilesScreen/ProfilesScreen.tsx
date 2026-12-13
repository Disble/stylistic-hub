import { Button, MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useState } from 'react'
import type { ProfileDocument } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { ProfileWorkspace } from '../profile-workspace'
import { useStyles } from './profiles-screen.constants'
import { listDocuments } from './profiles-screen.helpers'

/** The Profiles screen: every document the hub knows, and the open one's profile to read, edit and change with Pi. */
export function ProfilesScreen() {
  const styles = useStyles()
  const [documents, setDocuments] = useState<ProfileDocument[]>()
  const [selectedId, setSelectedId] = useState<string>()
  const [error, setError] = useState<string>()
  const onLoaded = useCallback((list: ProfileDocument[]) => {
    setDocuments(list)
    setSelectedId((open) => (list.some((item) => item.id === open) ? open : list[0]?.id))
  }, [])
  const load = useServerLoad(listDocuments, onLoaded)

  const replace = useCallback((document: ProfileDocument) => {
    setDocuments((list) => list?.map((item) => (item.id === document.id ? document : item)))
  }, [])

  const rename = useCallback(async (id: string, title: string | null) => {
    try {
      const renamed = await window.hub.profiles.rename(id, title)
      setDocuments((list) => list?.map((item) => (item.id === id ? { ...item, title: renamed.title } : item)))
      setError(undefined)
    } catch (reason) {
      setError(errorMessage(reason))
    }
  }, [])

  if (load.waiting) return <ServerWaiting label="Starting the hub server…" />
  if (!documents) {
    return (
      <div className={styles.empty}>
        <h1 className={styles.title}>Profiles</h1>
        <MessageBar intent="error">
          <MessageBarBody>{load.error}</MessageBarBody>
          <MessageBarActions>
            <Button onClick={load.retry}>Try again</Button>
          </MessageBarActions>
        </MessageBar>
      </div>
    )
  }
  if (documents.length === 0 || !selectedId) {
    return (
      <div className={styles.empty}>
        <h1 className={styles.title}>Profiles</h1>
        {error && (
          <MessageBar intent="error">
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        )}
        <p className={styles.text}>
          No documents yet. The hub writes a profile for each document after its first analysis in Word.
        </p>
      </div>
    )
  }
  return (
    <ProfileWorkspace
      key={selectedId}
      documents={documents}
      documentId={selectedId}
      error={error}
      onSelect={setSelectedId}
      onRename={rename}
      onStored={replace}
    />
  )
}
