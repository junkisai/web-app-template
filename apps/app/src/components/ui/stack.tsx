import type { ComponentPropsWithoutRef, ElementType } from 'react'

import * as stylex from '@stylexjs/stylex'

import type { StyleXStyles } from '@stylexjs/stylex'

type Props<Element extends ElementType> = Omit<
  ComponentPropsWithoutRef<Element>,
  'as' | 'className' | 'style'
> & {
  as?: Element
  direction?: 'horizontal' | 'vertical'
  gap: keyof typeof gaps
  align?: 'center'
  justify?: 'between'
  wrap?: 'wrap'
  xstyle?: StyleXStyles
}

export function Stack<Element extends ElementType = 'div'>({
  as,
  direction = 'vertical',
  gap,
  align,
  justify,
  wrap,
  xstyle,
  ...props
}: Props<Element>) {
  const Component: ElementType = as ?? 'div'

  return (
    <Component
      {...props}
      {...stylex.props(
        styles.base,
        direction === 'vertical' && styles.vertical,
        gaps[gap],
        align === 'center' && styles.alignCenter,
        justify === 'between' && styles.justifyBetween,
        wrap === 'wrap' && styles.wrap,
        xstyle,
      )}
    />
  )
}

const styles = stylex.create({
  base: { display: 'flex' },
  vertical: { flexDirection: 'column' },
  alignCenter: { alignItems: 'center' },
  justifyBetween: { justifyContent: 'space-between' },
  wrap: { flexWrap: 'wrap' },
})

const gaps = stylex.create({
  1: { gap: '0.25rem' },
  2: { gap: '0.5rem' },
  3: { gap: '0.75rem' },
  4: { gap: '1rem' },
  6: { gap: '1.5rem' },
  12: { gap: '3rem' },
})
