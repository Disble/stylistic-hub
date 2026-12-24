import { useState } from 'react'
import {
  errorMessage,
  isWordModule,
  onThisComputer,
  providerReady,
  useLanguageToolStatus,
  useLibrary,
  useProviderState,
  useServerStatus,
  useWordStatus,
  wordModule,
  wordModuleId,
  wordReady,
  type Screen
} from '../../hub-state'
import { Page, Section } from '../../ui/layout'
import { StepList } from '../../StepList'
import { useWordSwitch } from '../../word/use-word-switch'
import { languageToolStep } from '../language-tool-step'
import { ModuleCard } from '../module-card'
import { NextStepCard, nextStep } from '../next-step-card'
import { ServerCard } from '../server-card'
import { ServerPill } from '../server-pill'
import { WordCard } from '../word-card'
import { useStyles } from './home-screen.constants'

/** Where the user stands with the setup, what to do next, and the components on this computer. */
export function HomeScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  const styles = useStyles()
  const server = useServerStatus()
  const provider = useProviderState()
  const { status: word } = useWordStatus()
  const languageTool = useLanguageToolStatus()
  const { library, refresh } = useLibrary()
  const wordSwitch = useWordSwitch(word, library)
  const [installing, setInstalling] = useState(false)
  const [installError, setInstallError] = useState<string | undefined>()
  const inWord = wordReady(word)
  const withModel = providerReady(provider)
  // The Word card stands for every Word module, and the server has its own.
  const otherModules = (library?.components ?? []).filter(
    (component) => component.kind === 'module' && onThisComputer(component) && !isWordModule(component)
  )

  /** Requests the same catalog installation as the Library screen; nothing is installed automatically. */
  const installWord = () => {
    setInstalling(true)
    setInstallError(undefined)
    window.hub.library
      .install(wordModuleId(word))
      .then(refresh, (reason: unknown) => setInstallError(errorMessage(reason)))
      .finally(() => setInstalling(false))
  }

  const steps = [
    { label: 'Local server running', done: server?.state === 'running' },
    {
      label: withModel ? `AI provider connected · ${provider?.model?.name}` : 'AI provider connected',
      done: withModel
    },
    { label: 'Stylistic added to Word', done: inWord },
    languageToolStep(languageTool)
  ]

  return (
    <Page
      title="Welcome to Stylistic"
      description="Editorial suggestions inside Word, written as native Track Changes. Set up the hub once, then work from Word."
      actions={server && <ServerPill server={server} />}
    >
      <Section title="Next steps" caption={`${steps.filter((s) => s.done).length} of ${steps.length} done`}>
        {server && provider && word && (
          <NextStepCard next={nextStep(server, provider, inWord)} onOpen={onOpen} />
        )}
        <StepList steps={steps} />
      </Section>

      <Section title="Components" caption="What runs on this computer">
        <div className={styles.cards}>
          <WordCard
            word={word}
            server={server}
            module={wordModule(library, wordModuleId(word))}
            catalogKnown={Boolean(library?.catalog)}
            installing={installing}
            installError={installError}
            onInstall={installWord}
            wordSwitch={wordSwitch}
            onOpen={onOpen}
          />
          {otherModules.map((module) => (
            <ModuleCard key={module.id} module={module} catalog={Boolean(library?.catalog)} onOpen={onOpen} />
          ))}
          <ServerCard server={server} onOpen={onOpen} />
        </div>
      </Section>
    </Page>
  )
}
