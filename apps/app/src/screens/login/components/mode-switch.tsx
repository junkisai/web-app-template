import * as stylex from '@stylexjs/stylex'

import { Card } from '@/components/ui/card'
import { colors } from '@/styles/tokens.stylex'

import type { AuthMode } from '../hooks/use-login'

type Props = {
  mode: AuthMode
  onChange: (mode: AuthMode) => void
}

export function ModeSwitch({ mode, onChange }: Props) {
  return (
    <Card radius="full" tone="muted" xstyle={styles.switch}>
      <ModeButton
        label="Sign in"
        active={mode === 'sign-in'}
        onClick={() => onChange('sign-in')}
      />
      <ModeButton
        label="Create account"
        active={mode === 'sign-up'}
        onClick={() => onChange('sign-up')}
      />
    </Card>
  )
}

function ModeButton(props: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      {...stylex.props(
        styles.button,
        props.active ? styles.buttonActive : styles.buttonInactive,
      )}
    >
      {props.label}
    </button>
  )
}

const styles = stylex.create({
  switch: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    padding: '0.25rem',
  },
  button: {
    paddingBlock: '0.5rem',
    paddingInline: '1rem',
    borderRadius: '9999px',
    fontSize: '0.875rem',
    fontWeight: 500,
    lineHeight: '1.25rem',
  },
  buttonActive: {
    color: colors.textInverse,
    backgroundColor: colors.surfaceInverse,
  },
  buttonInactive: {
    color: {
      default: colors.textSubtle,
      ':hover': colors.text,
    },
  },
})
