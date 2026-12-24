import type { ComponentPropsWithoutRef } from 'react'

import * as stylex from '@stylexjs/stylex'
import { Link } from '@tanstack/react-router'

import { colors } from '@/styles/tokens.stylex'

import type { StyleXStyles } from '@stylexjs/stylex'
import type { LinkComponentProps } from '@tanstack/react-router'

type LookProps = {
  variant: keyof typeof variants
  size?: keyof typeof sizes
  xstyle?: StyleXStyles
}

type ButtonProps = Omit<
  ComponentPropsWithoutRef<'button'>,
  'className' | 'style'
> &
  LookProps

export function Button({
  variant,
  size = 'md',
  xstyle,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      {...props}
      {...stylex.props(
        styles.base,
        variants[variant],
        sizes[size],
        styles.disableable,
        xstyle,
      )}
    />
  )
}

export function ButtonLink({
  variant,
  size = 'md',
  xstyle,
  ...props
}: Omit<LinkComponentProps, 'className' | 'style'> & LookProps) {
  return (
    <Link
      {...props}
      {...stylex.props(styles.base, variants[variant], sizes[size], xstyle)}
    />
  )
}

const styles = stylex.create({
  base: {
    borderRadius: '9999px',
    fontSize: '0.875rem',
    lineHeight: '1.25rem',
  },
  disableable: {
    cursor: { default: null, ':disabled': 'not-allowed' },
    opacity: { default: null, ':disabled': 0.6 },
  },
})

const variants = stylex.create({
  primary: {
    fontWeight: 500,
    color: colors.textInverse,
    backgroundColor: {
      default: colors.accent,
      ':hover': colors.accentHover,
    },
  },
  inverse: {
    fontWeight: 500,
    color: colors.textInverse,
    backgroundColor: {
      default: colors.surfaceInverse,
      ':hover': colors.surfaceInverseHover,
    },
  },
  outline: {
    borderColor: {
      default: colors.borderStrong,
      ':hover': colors.borderHover,
    },
    borderStyle: 'solid',
    borderWidth: '1px',
    color: colors.textBody,
  },
})

const sizes = stylex.create({
  md: { paddingBlock: '0.5rem', paddingInline: '1rem' },
  lg: { paddingBlock: '0.75rem', paddingInline: '1.25rem' },
})
