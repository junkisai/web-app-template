import * as stylex from '@stylexjs/stylex'

import { Card } from '@/components/ui/card'
import { Stack } from '@/components/ui/stack'
import { Text } from '@/components/ui/text'
import { colors } from '@/styles/tokens.stylex'

export function Hero() {
  return (
    <Card as="section" radius="xl" isElevated xstyle={styles.section}>
      <Stack gap={12} justify="between" xstyle={styles.inner}>
        <Stack gap={6}>
          <Card radius="full" tone="muted" xstyle={styles.badge}>
            Better Auth
          </Card>

          <Stack gap={4}>
            <Text size="sm" color="accent" isUppercase xstyle={styles.eyebrow}>
              Access Ledger
            </Text>
            <Text
              as="h1"
              weight="semibold"
              color="primary"
              xstyle={styles.title}
            >
              Sign in without turning the app into a side quest.
            </Text>
            <Text color="muted" xstyle={styles.lead}>
              The auth stack is wired to Better Auth, Cloudflare D1, and
              TanStack Start. This screen exists to validate the flow end to
              end, not to hide it behind a placeholder.
            </Text>
          </Stack>
        </Stack>

        <div {...stylex.props(styles.valueGrid)}>
          <ValueCard
            label="Email + Password"
            value="Active"
            detail="Credential login is enabled on the server."
          />
          <ValueCard
            label="Cookie Handling"
            value="TanStack"
            detail="Session cookies are bridged through the Better Auth plugin."
          />
          <ValueCard
            label="Database"
            value="Cloudflare D1"
            detail="User, session, account, and verification tables are migrated."
          />
        </div>
      </Stack>
    </Card>
  )
}

function ValueCard(props: { label: string; value: string; detail: string }) {
  return (
    <Card radius="lg" tone="muted" xstyle={styles.valueCard}>
      <Text size="xs" color="subtle" isUppercase xstyle={styles.valueCardLabel}>
        {props.label}
      </Text>
      <Text
        size="2xl"
        weight="semibold"
        color="primary"
        xstyle={styles.valueCardValue}
      >
        {props.value}
      </Text>
      <Text size="sm" color="muted" xstyle={styles.valueCardDetail}>
        {props.detail}
      </Text>
    </Card>
  )
}

const styles = stylex.create({
  section: {
    padding: {
      default: '2rem',
      '@media (min-width: 64rem)': '3rem',
    },
  },
  inner: { height: '100%' },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingBlock: '0.25rem',
    paddingInline: '0.75rem',
    fontSize: '0.75rem',
    lineHeight: '1rem',
    color: colors.textSubtle,
    textTransform: 'uppercase',
    letterSpacing: '0.28em',
  },
  eyebrow: { letterSpacing: '0.3em' },
  title: {
    fontSize: {
      default: '3rem',
      '@media (min-width: 48rem)': '3.75rem',
    },
    lineHeight: 1,
  },
  lead: {
    maxWidth: '36rem',
    fontSize: {
      default: '1rem',
      '@media (min-width: 48rem)': '1.125rem',
    },
    lineHeight: '1.75rem',
  },
  valueGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: null,
      '@media (min-width: 48rem)': 'repeat(3, minmax(0, 1fr))',
    },
    gap: '1rem',
  },
  valueCard: { padding: '1rem' },
  valueCardLabel: { letterSpacing: '0.22em' },
  valueCardValue: { marginTop: '0.75rem' },
  valueCardDetail: { marginTop: '0.5rem', lineHeight: '1.5rem' },
})
