import * as stylex from '@stylexjs/stylex'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Stack } from '@/components/ui/stack'
import { Text } from '@/components/ui/text'
import { colors } from '@/styles/tokens.stylex'

type Props = {
  user: { id: string; name: string; email: string }
  isBusy: boolean
  isSigningOut: boolean
  onSignOut: () => void
}

export function ActiveSession({
  user,
  isBusy,
  isSigningOut,
  onSignOut,
}: Props) {
  return (
    <Card radius="lg" tone="muted" xstyle={styles.card}>
      <Stack gap={1}>
        <Text size="sm" color="subtle" isUppercase xstyle={styles.label}>
          Active session
        </Text>
        <Text as="h3" size="xl" weight="semibold" color="primary">
          {user.name}
        </Text>
        <Text size="sm" color="muted">
          {user.email}
        </Text>
      </Stack>

      <dl {...stylex.props(styles.detailList)}>
        <Card radius="md" xstyle={styles.detailRow}>
          <dt>User ID</dt>
          <Text as="dd" size="xs" color="primary" isMono>
            {user.id}
          </Text>
        </Card>
      </dl>

      <Button
        variant="inverse"
        size="lg"
        onClick={onSignOut}
        disabled={isBusy}
        xstyle={styles.signOutButton}
      >
        {isSigningOut ? 'Signing out...' : 'Sign out'}
      </Button>
    </Card>
  )
}

const styles = stylex.create({
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    padding: '1.25rem',
  },
  label: { letterSpacing: '0.2em' },
  detailList: {
    display: 'grid',
    gap: '0.75rem',
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
    color: colors.textMuted,
  },
  detailRow: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBlock: '0.75rem',
    paddingInline: '1rem',
  },
  signOutButton: { width: '100%' },
})
