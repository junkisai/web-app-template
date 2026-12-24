import type { ComponentPropsWithoutRef, ElementType } from 'react'

import * as stylex from '@stylexjs/stylex'

import { colors, fonts } from '@/styles/tokens.stylex'

import type { StyleXStyles } from '@stylexjs/stylex'

type Props<Element extends ElementType> = Omit<
  ComponentPropsWithoutRef<Element>,
  'as' | 'className' | 'color' | 'style'
> & {
  as?: Element
  size?: keyof typeof sizes
  weight?: keyof typeof weights
  color?: keyof typeof textColors
  isMono?: boolean
  isUppercase?: boolean
  xstyle?: StyleXStyles
}

export function Text<Element extends ElementType = 'p'>({
  as,
  size,
  weight,
  color,
  isMono = false,
  isUppercase = false,
  xstyle,
  ...props
}: Props<Element>) {
  const Component: ElementType = as ?? 'p'

  return (
    <Component
      {...props}
      {...stylex.props(
        size && sizes[size],
        weight && weights[weight],
        color && textColors[color],
        isMono && styles.mono,
        isUppercase && styles.uppercase,
        xstyle,
      )}
    />
  )
}

const styles = stylex.create({
  mono: { fontFamily: fonts.mono },
  uppercase: { textTransform: 'uppercase' },
})

const sizes = stylex.create({
  xs: { fontSize: '0.75rem', lineHeight: '1rem' },
  sm: { fontSize: '0.875rem', lineHeight: '1.25rem' },
  xl: { fontSize: '1.5rem', lineHeight: '2rem' },
  '2xl': { fontSize: '1.875rem', lineHeight: '2.25rem' },
})

const weights = stylex.create({
  medium: { fontWeight: 500 },
  semibold: { fontWeight: 600 },
  bold: { fontWeight: 700 },
})

const textColors = stylex.create({
  primary: { color: colors.text },
  body: { color: colors.textBody },
  muted: { color: colors.textMuted },
  subtle: { color: colors.textSubtle },
  accent: { color: colors.accent },
  accentLight: { color: colors.accentText },
})
