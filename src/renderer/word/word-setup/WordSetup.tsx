import { DetailsAside } from '../details-aside'
import { SetupSteps } from '../setup-steps'
import { useStyles } from './word-setup.constants'
import type { WordSetupProps } from './word-setup.types'

/** The numbered setup steps beside the add-in's details, once the module is downloaded. */
export function WordSetup({ status, steps, current, address, busy, onAction }: WordSetupProps) {
  const styles = useStyles()
  return (
    <div className={styles.layout}>
      <SetupSteps steps={steps} current={current} busy={busy} onAction={onAction} />
      <DetailsAside status={status} address={address} busy={busy} onAction={onAction} />
    </div>
  )
}
