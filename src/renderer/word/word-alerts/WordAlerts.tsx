import { MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components'

/** The notice while Windows may ask to trust the certificate, and why adding Stylistic to Word failed. */
export function WordAlerts({ connecting, error }: { connecting: boolean; error: string | undefined }) {
  return (
    <>
      {connecting && (
        <MessageBar intent="info" role="status">
          <MessageBarBody>
            <MessageBarTitle>Windows may ask you to trust the Stylistic certificate</MessageBarTitle>
            Check the taskbar for the prompt and choose Yes. It only appears the first time, or after the
            certificate is renewed.
          </MessageBarBody>
        </MessageBar>
      )}

      {error && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>
            <MessageBarTitle>Stylistic was not added to Word</MessageBarTitle>
            {error}
          </MessageBarBody>
        </MessageBar>
      )}
    </>
  )
}
