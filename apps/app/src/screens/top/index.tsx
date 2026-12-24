import { useState, useTransition } from 'react'

import * as stylex from '@stylexjs/stylex'

import { Button, ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Stack } from '@/components/ui/stack'
import { Text } from '@/components/ui/text'
import { colors } from '@/styles/tokens.stylex'
import { authClient } from '@packages/auth/auth-client'

import type { User } from '@/features/users/types/user'

type Props = {
  users: User[]
}

export function TopPage({ users }: Props) {
  const session = authClient.useSession()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function onSignOut() {
    setErrorMessage(null)

    startTransition(() => {
      void signOut()
    })
  }

  async function signOut() {
    const result = await authClient.signOut()

    if (result.error) {
      setErrorMessage(result.error.message ?? 'Failed to sign out.')
      return
    }

    await session.refetch()
  }

  return (
    <Stack as="main" gap={6} xstyle={styles.main}>
      <Stack gap={2}>
        <Text as="h1" size="2xl" weight="bold" color="accentLight">
          Hello, TanStack Start!
        </Text>
        <Text size="sm" color="muted">
          Better Auth is connected. Use the login screen to create an account
          and confirm the session state.
        </Text>
      </Stack>

      <Card as="section" radius="md" xstyle={styles.card}>
        <Stack direction="horizontal" gap={3} align="center" wrap="wrap">
          <ButtonLink to="/login" variant="primary">
            Open login screen
          </ButtonLink>

          {session.data ? (
            <Button variant="outline" onClick={onSignOut} disabled={isPending}>
              {isPending ? 'Signing out...' : 'Sign out'}
            </Button>
          ) : null}
        </Stack>

        {session.isPending ? (
          <Text size="sm" color="subtle">
            Loading current session...
          </Text>
        ) : session.data ? (
          <Stack gap={1} xstyle={styles.sessionInfo}>
            <p>
              Signed in as{' '}
              <Text as="span" weight="medium">
                {session.data.user.email}
              </Text>
            </p>
            <p>Name: {session.data.user.name}</p>
            <Text size="xs" isMono>
              User ID: {session.data.user.id}
            </Text>
          </Stack>
        ) : (
          <Text size="sm" color="muted">
            No active session. Open the login screen to authenticate.
          </Text>
        )}

        {errorMessage ? (
          <Card radius="sm" tone="danger" xstyle={styles.errorBox}>
            {errorMessage}
          </Card>
        ) : null}
      </Card>

      <Stack as="section" gap={3}>
        <Stack as="ul" gap={2}>
          {users.map((row) => (
            <Card as="li" key={row.id} radius="sm" xstyle={styles.userItem}>
              {row.name}
            </Card>
          ))}
        </Stack>
      </Stack>
    </Stack>
  )
}

const styles = stylex.create({
  main: {
    width: '100%',
    maxWidth: '48rem',
    minHeight: '100vh',
    marginInline: 'auto',
    paddingBlock: '4rem',
    paddingInline: '1.5rem',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    padding: '1.25rem',
  },
  sessionInfo: {
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
    color: colors.textBody,
  },
  errorBox: {
    paddingBlock: '0.75rem',
    paddingInline: '1rem',
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
  },
  userItem: {
    paddingBlock: '0.75rem',
    paddingInline: '1rem',
  },
})
