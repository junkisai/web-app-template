import * as stylex from '@stylexjs/stylex'

import { Hero } from './components/hero'
import { SessionDesk } from './components/session-desk'

export function LoginPage() {
  return (
    <main {...stylex.props(styles.main)}>
      <div {...stylex.props(styles.layout)}>
        <Hero />
        <SessionDesk />
      </div>
    </main>
  )
}

const styles = stylex.create({
  main: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    maxWidth: '72rem',
    minHeight: '100vh',
    marginInline: 'auto',
    paddingBlock: '2.5rem',
    paddingInline: '1.5rem',
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: {
      default: null,
      '@media (min-width: 64rem)': '1.15fr 0.85fr',
    },
    gap: '1.5rem',
    width: '100%',
  },
})
