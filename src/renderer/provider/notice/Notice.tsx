import { Link, Spinner, Text } from '@fluentui/react-components'
import type { LoginNotice } from '../../../shared/login/login'

/** One message from the provider's sign-in flow. */
export function Notice({ notice }: { notice: LoginNotice }) {
  switch (notice.type) {
    case 'auth_url':
      return (
        <Text as="p" block>
          {notice.instructions ?? 'Finish signing in in your browser.'}{' '}
          <Link href={notice.url} target="_blank">
            Open the sign-in page
          </Link>
        </Text>
      )
    case 'device_code':
      return (
        <Text as="p" block>
          Enter this code on{' '}
          <Link href={notice.verificationUri} target="_blank">
            {notice.verificationUri}
          </Link>
          :{' '}
          <Text weight="semibold" font="monospace" size={500}>
            {notice.userCode}
          </Text>
        </Text>
      )
    case 'progress':
      return <Spinner size="tiny" label={notice.message} />
    case 'info':
      return (
        <Text as="p" block>
          {notice.message}
          {notice.links?.map((link) => (
            <span key={link.url}>
              {' '}
              <Link href={link.url} target="_blank">
                {link.label ?? link.url}
              </Link>
            </span>
          ))}
        </Text>
      )
  }
}
