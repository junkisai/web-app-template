import * as stylex from '@stylexjs/stylex'

import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Stack } from '@/components/ui/stack'
import { Text } from '@/components/ui/text'
import { colors } from '@/styles/tokens.stylex'

import { useLogin } from '../hooks/use-login'
import { ActiveSession } from './active-session'
import { CredentialForm } from './credential-form'

export function SessionDesk() {
  const login = useLogin()

  return (
    <Card as="section" radius="xl" isElevated xstyle={styles.section}>
      <Stack gap={6}>
        <Stack direction="horizontal" gap={4} align="center" justify="between">
          <div>
            <Text size="sm" color="subtle" isUppercase xstyle={styles.label}>
              Session Desk
            </Text>
            <Text as="h2" size="2xl" weight="semibold" color="primary">
              {login.user ? 'You are already in.' : 'Open a session.'}
            </Text>
          </div>
          <ButtonLink to="/" variant="outline" xstyle={styles.homeLink}>
            Back home
          </ButtonLink>
        </Stack>

        {login.feedback ? (
          <Card radius="md" tone={login.feedback.tone} xstyle={styles.feedback}>
            {login.feedback.message}
          </Card>
        ) : null}

        {login.user ? (
          <ActiveSession
            user={login.user}
            isBusy={login.isBusy}
            isSigningOut={login.isSigningOut}
            onSignOut={login.onSignOut}
          />
        ) : (
          <CredentialForm
            mode={login.mode}
            form={login.form}
            isBusy={login.isBusy}
            isSubmitting={login.isSubmitting}
            onModeChange={login.setMode}
            onFieldChange={login.updateField}
            onSubmit={login.onSubmit}
          />
        )}
      </Stack>
    </Card>
  )
}

const styles = stylex.create({
  section: {
    padding: {
      default: '1.5rem',
      '@media (min-width: 48rem)': '2rem',
    },
  },
  label: { letterSpacing: '0.24em' },
  homeLink: {
    color: {
      default: colors.textMuted,
      ':hover': colors.text,
    },
  },
  feedback: {
    paddingBlock: '0.75rem',
    paddingInline: '1rem',
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
  },
})
