import { Button } from '@fluentui/react-components'
import { useStyles } from './canvas-card.constants'
import type { KindBodyProps } from './canvas-card.types'

/**
 * A question and one button per option. The user's pick is stored in the hub, where the agent reads it; before one is
 * made the first option is the suggested one, and after it the picked option is.
 */
export function ChooseOneBody({ card, context }: KindBodyProps<'choose_one'>) {
  const styles = useStyles()
  const { question, options } = card.data
  const picked = card.choice ?? options[0]
  return (
    <>
      <p className={styles.text}>{question}</p>
      <div className={styles.options}>
        {options.map((option) => (
          <Button
            key={option}
            className={styles.option}
            appearance={option === picked ? 'primary' : 'secondary'}
            aria-pressed={card.choice === option}
            onClick={() => context.onChoose(card.id, option)}
          >
            {option}
          </Button>
        ))}
      </div>
      {card.choice && <p className={styles.quiet}>You chose: {card.choice}</p>}
    </>
  )
}
