import type { LoginNotice, LoginPrompt } from './login.types'

/** Copies a notice keeping only the known fields, so nothing extra reaches the UI. */
export function cleanNotice(notice: LoginNotice, redact: (text: string) => string): LoginNotice {
  switch (notice.type) {
    case 'info':
      return {
        type: 'info',
        message: redact(notice.message),
        ...(notice.links === undefined
          ? {}
          : {
              links: notice.links.map((l) => ({
                url: l.url,
                ...(l.label === undefined ? {} : { label: l.label })
              }))
            })
      }
    case 'auth_url':
      return {
        type: 'auth_url',
        url: notice.url,
        ...(notice.instructions === undefined ? {} : { instructions: redact(notice.instructions) })
      }
    case 'device_code':
      return {
        type: 'device_code',
        userCode: notice.userCode,
        verificationUri: notice.verificationUri,
        ...(notice.intervalSeconds === undefined ? {} : { intervalSeconds: notice.intervalSeconds }),
        ...(notice.expiresInSeconds === undefined ? {} : { expiresInSeconds: notice.expiresInSeconds })
      }
    case 'progress':
      return { type: 'progress', message: redact(notice.message) }
  }
}

/** Copies a prompt keeping only the known fields. */
export function cleanPrompt(prompt: LoginPrompt): LoginPrompt {
  if (prompt.type === 'select') {
    return {
      type: 'select',
      message: prompt.message,
      options: prompt.options.map((o) => ({
        id: o.id,
        label: o.label,
        ...(o.description === undefined ? {} : { description: o.description })
      }))
    }
  }
  return {
    type: prompt.type,
    message: prompt.message,
    ...(prompt.placeholder === undefined ? {} : { placeholder: prompt.placeholder })
  }
}
