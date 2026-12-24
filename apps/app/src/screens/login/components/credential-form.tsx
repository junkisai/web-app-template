import type { FormEvent } from 'react'

import * as stylex from '@stylexjs/stylex'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Stack } from '@/components/ui/stack'
import { colors } from '@/styles/tokens.stylex'

import { ModeSwitch } from './mode-switch'
import { TextField } from './text-field'

import type { AuthMode, FormState } from '../hooks/use-login'

type Props = {
  mode: AuthMode
  form: FormState
  isBusy: boolean
  isSubmitting: boolean
  onModeChange: (mode: AuthMode) => void
  onFieldChange: <Key extends keyof FormState>(
    key: Key,
    value: FormState[Key],
  ) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function CredentialForm({
  mode,
  form,
  isBusy,
  isSubmitting,
  onModeChange,
  onFieldChange,
  onSubmit,
}: Props) {
  const submitLabel = mode === 'sign-in' ? 'Sign in' : 'Create account'

  return (
    <>
      <ModeSwitch mode={mode} onChange={onModeChange} />

      <Stack as="form" gap={4} onSubmit={onSubmit}>
        {mode === 'sign-up' ? (
          <TextField
            label="Display name"
            value={form.name}
            onChange={(value) => onFieldChange('name', value)}
            placeholder="A name for the session ledger"
          />
        ) : null}

        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={(value) => onFieldChange('email', value)}
          placeholder="pilot@example.com"
        />

        <TextField
          label="Password"
          type="password"
          minLength={8}
          value={form.password}
          onChange={(value) => onFieldChange('password', value)}
          placeholder="At least 8 characters"
        />

        <Card as="label" radius="md" tone="muted" xstyle={styles.rememberMe}>
          <input
            type="checkbox"
            checked={form.rememberMe}
            onChange={(event) =>
              onFieldChange('rememberMe', event.currentTarget.checked)
            }
            {...stylex.props(styles.checkbox)}
          />
          Keep the session alive on this browser
        </Card>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isBusy}
          xstyle={styles.submitButton}
        >
          {isSubmitting ? 'Working...' : submitLabel}
        </Button>
      </Stack>
    </>
  )
}

const styles = stylex.create({
  rememberMe: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
    paddingBlock: '0.75rem',
    paddingInline: '1rem',
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
    color: colors.textMuted,
  },
  checkbox: {
    width: '1rem',
    height: '1rem',
    accentColor: colors.accent,
  },
  submitButton: { width: '100%', fontWeight: 600 },
})
