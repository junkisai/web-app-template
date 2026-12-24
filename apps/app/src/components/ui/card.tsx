import type { ComponentPropsWithoutRef, ElementType } from 'react'

import * as stylex from '@stylexjs/stylex'

import { colors } from '@/styles/tokens.stylex'

import type { StyleXStyles } from '@stylexjs/stylex'

type Props<Element extends ElementType> = Omit<
  ComponentPropsWithoutRef<Element>,
  'as' | 'className' | 'style'
> & {
  as?: Element
  tone?: keyof typeof tones
  radius: keyof typeof radii
  isElevated?: boolean
  xstyle?: StyleXStyles
}

export function Card<Element extends ElementType = 'div'>({
  as,
  tone = 'default',
  radius,
  isElevated = false,
  xstyle,
  ...props
}: Props<Element>) {
  const Component: ElementType = as ?? 'div'

  return (
    <Component
      {...props}
      {...stylex.props(
        styles.base,
        tones[tone],
        radii[radius],
        isElevated && styles.elevated,
        xstyle,
      )}
    />
  )
}

const styles = stylex.create({
  base: {
    borderStyle: 'solid',
    borderWidth: '1px',
  },
  elevated: {
    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  },
})

const tones = stylex.create({
  default: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  muted: {
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  success: {
    borderColor: colors.successBorder,
    color: colors.successText,
    backgroundColor: colors.successSurface,
  },
  danger: {
    borderColor: colors.dangerBorder,
    color: colors.dangerText,
    backgroundColor: colors.dangerSurface,
  },
})

const radii = stylex.create({
  sm: { borderRadius: '0.75rem' },
  md: { borderRadius: '1rem' },
  lg: { borderRadius: '1.5rem' },
  xl: { borderRadius: '2rem' },
  full: { borderRadius: '9999px' },
})
