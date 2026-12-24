import { useState, useTransition } from 'react'
import type { FormEvent } from 'react'

import { useNavigate } from '@tanstack/react-router'

import { authClient } from '@packages/auth/auth-client'

export type AuthMode = 'sign-in' | 'sign-up'

export type FormState = {
  name: string
  email: string
  password: string
  rememberMe: boolean
}

type Feedback = {
  tone: 'danger' | 'success'
  message: string
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  password: '',
  rememberMe: true,
}

export function useLogin() {
  const navigate = useNavigate()
  const session = authClient.useSession()
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [form, setForm] = useState<FormState>(INITIAL_FORM)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [isSubmitting, startSubmittingTransition] = useTransition()
  const [isSigningOut, startSignOutTransition] = useTransition()

  const isBusy = isSubmitting || isSigningOut || session.isPending

  function updateField<Key extends keyof FormState>(
    key: Key,
    value: FormState[Key],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)

    startSubmittingTransition(() => {
      void submit()
    })
  }

  async function submit() {
    try {
      if (mode === 'sign-in') {
        const result = await authClient.signIn.email({
          email: form.email,
          password: form.password,
          rememberMe: form.rememberMe,
        })

        if (result.error) {
          throw result.error
        }

        setFeedback({
          tone: 'success',
          message: `Welcome back, ${result.data.user.name}. Redirecting now.`,
        })
      } else {
        const result = await authClient.signUp.email({
          name: form.name.trim() || inferNameFromEmail(form.email),
          email: form.email,
          password: form.password,
        })

        if (result.error) {
          throw result.error
        }

        setFeedback({
          tone: 'success',
          message: `Account created for ${result.data.user.email}. Redirecting now.`,
        })
      }

      await session.refetch()
      await navigate({ to: '/' })
    } catch (error) {
      setFeedback({
        tone: 'danger',
        message: getErrorMessage(error),
      })
    }
  }

  function onSignOut() {
    setFeedback(null)

    startSignOutTransition(() => {
      void signOut()
    })
  }

  async function signOut() {
    try {
      const result = await authClient.signOut()

      if (result.error) {
        throw result.error
      }

      await session.refetch()
      setFeedback({
        tone: 'success',
        message: 'Session cleared. You can sign in again with another account.',
      })
    } catch (error) {
      setFeedback({
        tone: 'danger',
        message: getErrorMessage(error),
      })
    }
  }

  return {
    user: session.data?.user,
    mode,
    setMode,
    form,
    updateField,
    feedback,
    isBusy,
    isSubmitting,
    isSigningOut,
    onSubmit,
    onSignOut,
  }
}

function inferNameFromEmail(email: string) {
  return email.split('@')[0] || 'New User'
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = error.message

    if (typeof message === 'string' && message.length > 0) {
      return message
    }
  }

  return 'Authentication failed. Check the credentials and try again.'
}
