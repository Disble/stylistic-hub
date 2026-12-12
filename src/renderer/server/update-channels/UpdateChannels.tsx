import { Field, Select } from '@fluentui/react-components'
import { useEffect, useState } from 'react'
import type { Channel, Channels } from '../../../shared/bridge'
import { Section, Surface } from '../../ui/layout'

/** The release channel of the server and of the hub (odd/tasks/channels.md S5); a change checks for updates. */
export function UpdateChannels({ run }: { run: (action: () => Promise<void>) => void }) {
  const [channels, setChannels] = useState<Channels | undefined>()
  useEffect(() => {
    run(async () => setChannels(await window.hub.server.channels()))
  }, [run])

  const choose = (target: keyof Channels, channel: Channel) => {
    setChannels((current) => current && { ...current, [target]: channel })
    run(() => window.hub.server.setChannel(target, channel))
  }

  const fields = [
    ['server', 'Server channel'],
    ['hub', 'Hub channel']
  ] as const
  return (
    <Section
      title="Updates"
      caption="Beta gets prereleases first; going back to stable installs its latest version"
    >
      <Surface>
        {fields.map(([target, label]) => (
          <Field key={target} label={label}>
            <Select
              value={channels?.[target] ?? 'stable'}
              onChange={(_event, data) => choose(target, data.value as Channel)}
            >
              <option value="stable">Stable</option>
              <option value="beta">Beta</option>
            </Select>
          </Field>
        ))}
      </Surface>
    </Section>
  )
}
