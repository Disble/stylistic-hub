import type { LoginNotice, LoginPrompt } from '../../../shared/login/login'

/** What the sign-in dialog shows for one running or finished sign-in. */
export interface LoginState {
  loginId: string
  providerId: string
  providerName: string
  status: 'running' | 'done' | 'failed' | 'cancelled'
  /** Notices in arrival order; only the latest progress message is kept. */
  notices: LoginNotice[]
  /** The question the flow is waiting on, if any. */
  prompt?: { promptId: string; prompt: LoginPrompt }
  /** Why the sign-in failed. */
  error?: string
}
