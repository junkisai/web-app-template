import type { ComponentPropsWithoutRef } from 'react'

import * as stylex from '@stylexjs/stylex'

import { Text } from '@/components/ui/text'
import { colors } from '@/styles/tokens.stylex'

type Props = Pick<
  ComponentPropsWithoutRef<'input'>,
  'minLength' | 'placeholder' | 'type'
> & {
  label: string
  value: string
  onChange: (value: string) => void
}

export function TextField({ label, onChange, ...props }: Props) {
  return (
    <label {...stylex.props(styles.field)}>
      <Text as="span" size="sm" weight="medium" color="primary">
        {label}
      </Text>
      <input
        required
        {...props}
        onChange={(event) => onChange(event.currentTarget.value)}
        {...stylex.props(styles.input)}
      />
    </label>
  )
}

const styles = stylex.create({
  // Stack にすると span が inline でなくなり、行送りが 4px 変わる
  // https://github.com/junkisai/web-app-template/pull/227
  field: { display: 'block' },
  input: {
    width: '100%',
    paddingBlock: '0.75rem',
    paddingInline: '1rem',
    borderColor: {
      default: colors.borderStrong,
      ':focus': colors.accentText,
    },
    borderStyle: 'solid',
    borderWidth: '1px',
    borderRadius: '1rem',
    backgroundColor: colors.surface,
    outlineStyle: 'none',
  },
})
