// Copied from dhub (src/main/domain, commit bd94206): the sign-in protocol Pi login flows need. Keep in sync; dhub's `LoginPort` is left out.
/** The sign-in methods a provider can offer. */
export type LoginAuthType = 'api_key' | 'oauth'

/** One choice of a `select` prompt. */
interface LoginPromptOption {
  id: string
  label: string
  description?: string
}

/** A question the provider's login flow asks the user. */
export type LoginPrompt =
  | { type: 'text' | 'secret' | 'manual_code'; message: string; placeholder?: string }
  | { type: 'select'; message: string; options: readonly LoginPromptOption[] }

/** Something the login flow tells the user; never carries a credential. */
export type LoginNotice =
  | { type: 'info'; message: string; links?: readonly { url: string; label?: string }[] }
  | { type: 'auth_url'; url: string; instructions?: string }
  | {
      type: 'device_code'
      userCode: string
      verificationUri: string
      intervalSeconds?: number
      expiresInSeconds?: number
    }
  | { type: 'progress'; message: string }

/** Every login event names its sign-in and provider, so a late one is easy to discard. */
export type LoginEvent = { loginId: string; providerId: string } & (
  | { type: 'login-notice'; notice: LoginNotice }
  | { type: 'login-prompt'; promptId: string; prompt: LoginPrompt }
  | { type: 'login-prompt-closed'; promptId: string }
  | { type: 'login-done' }
  | { type: 'login-failed'; message: string; cancelled: boolean }
)

/** The interaction a provider's login flow drives; a structural match for the SDK's. */
export interface LoginInteraction {
  /** Aborts the whole flow. */
  signal: AbortSignal
  /** Asks the user; rejects when the prompt is cancelled or aborted. */
  prompt(prompt: LoginPrompt & { signal?: AbortSignal }): Promise<string>
  notify(notice: LoginNotice): void
}

/** What the manager needs from its surroundings; all of it is injectable. */
export interface LoginManagerDeps {
  /** Runs one provider's login flow to completion. The credential never leaves the runner. */
  run(providerId: string, type: LoginAuthType, interaction: LoginInteraction): Promise<void>
  emit(event: LoginEvent): void
  /** Runs `fn` after `ms` milliseconds; returns a function that cancels it. */
  schedule(fn: () => void, ms: number): () => void
  newId(): string
  /** How long a sign-in may stay silent before it is abandoned. */
  staleMs: number
}

/** Starts and steers sign-ins; at most one is active per provider. */
export interface LoginManager {
  /** Starts a sign-in and returns its id; events follow through `emit`. */
  start(providerId: string, type: LoginAuthType): string
  /** Delivers the user's answer to an open prompt. */
  answerPrompt(loginId: string, promptId: string, value: string): void
  /** Rejects one open prompt, leaving the rest of the flow to decide what happens. */
  cancelPrompt(loginId: string, promptId: string): void
  /** Aborts the whole sign-in. */
  cancelLogin(loginId: string): void
}

/** `Omit` applied to each member of a union, so the members keep their own fields. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** The part of a login event that varies; the manager adds the ids. */
export type LoginEventBody = DistributiveOmit<LoginEvent, 'loginId' | 'providerId'>

/** A prompt waiting for an answer. */
interface Pending {
  prompt: LoginPrompt
  resolve(value: string): void
  reject(error: Error): void
  /** Stops listening to the SDK's per-prompt abort signal. */
  detach(): void
}

/** One sign-in that is still running. */
export interface Session {
  loginId: string
  providerId: string
  controller: AbortController
  /** Open prompts by id. */
  pending: Map<string, Pending>
  /** Every secret the user typed in this sign-in, so it can be redacted from messages. */
  secrets: Set<string>
  nextPrompt: number
  cancelTimer(): void
  finished: boolean
  /** When true the outcome is not reported: the sign-in was replaced by a newer one. */
  silent: boolean
  /** Settles once the provider's flow has returned, whatever way it ended. */
  ended: Promise<void>
}
