import { Badge } from '@fluentui/react-components'

/** The setup progress badge is presentation, separate from connection and download actions. */
export function SetupProgress({ current, total }: { current: number; total: number }) {
  if (current === -1)
    return (
      <Badge appearance="tint" color="success" size="large">
        Ready
      </Badge>
    )
  return (
    <Badge appearance="outline" color="informative" size="large">
      {`Step ${current + 1} of ${total}`}
    </Badge>
  )
}
