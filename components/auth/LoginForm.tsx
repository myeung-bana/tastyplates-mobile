import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, type TextInput } from 'react-native'
import { Link } from 'expo-router'
import type { User } from '@nhost/nhost-js'
import { useSignInEmailPassword } from '@nhost/react'

import { GoogleGLogo } from '@/components/brand/GoogleGLogo'
import { LegalConsentText } from '@/components/legal/LegalConsentText'
import { Button } from '@/components/ui/Button'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'
import { BORDER_SUBTLE, BRAND_PRIMARY_DARK, TEXT_HEADING, TEXT_MUTED } from '@/constants/brand'
import { SCREEN_FORGOT_PASSWORD } from '@/constants/screens'
import { FONT } from '@/constants/typography'
import { useGoogleSignIn } from '@/hooks/useGoogleSignIn'
import { loginScreenHref } from '@/lib/authRoutes'
import { isGoogleOnlyAccount } from '@/services/signInMethodService'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const WRONG_CREDENTIALS = 'Email or password is incorrect'
const GOOGLE_ONLY = 'This email uses Google sign-in'

export type SignInSuccessPayload = {
  needsEmailVerification: boolean
  user: User | null
  email?: string
}

export type LoginFormProps = {
  /** Optional resume path echoed into “Sign up” link query. */
  resume?: string
  /** When true, render inside the auth overlay page (it provides scroll + keyboard avoidance). */
  embedded?: boolean
  /** Called after a successful sign-in, or with `needsEmailVerification` for an unverified account. */
  onSignInSuccess: (payload: SignInSuccessPayload) => void | Promise<void>
  /** When embedded, switch to sign-up without router (optional). */
  onSwitchToSignUp?: () => void
  /** Embedded: leave the overlay and open Forgot password with this email filled in. */
  onForgotPassword?: (email: string) => void
}

/** Nhost reports an unverified address as `unverified-user` (sometimes only via the message). */
function isUnverified(error: { error?: string; message?: string } | null | undefined): boolean {
  return error?.error === 'unverified-user' || /verif/i.test(error?.message ?? '')
}

/**
 * Sign in with email (design "Welcome back"): Email, Password with eye, Forgot password?, then
 * Sign in · or · Continue with Google · terms · New to Tastyplates? Create account.
 * Errors never say which field was wrong; a Google-only account is told to use Google.
 */
export function LoginForm({ resume, embedded = false, onSignInSuccess, onSwitchToSignUp, onForgotPassword }: LoginFormProps) {
  const { signInEmailPassword, isLoading } = useSignInEmailPassword()
  const { continueWithGoogle, googleBusy } = useGoogleSignIn({
    onSuccess: (payload) => onSignInSuccess({ ...payload, email: payload.user?.email ?? undefined }),
  })

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const passwordRef = useRef<TextInput>(null)

  const busy = isLoading || checking

  const onSubmit = async () => {
    const trimmed = email.trim()
    setError(null)
    if (!EMAIL_RE.test(trimmed)) {
      setEmailError('Enter a valid email')
      return
    }
    if (!password) {
      setError(WRONG_CREDENTIALS)
      return
    }

    const result = await signInEmailPassword(trimmed, password)
    if (result.needsEmailVerification || (result.isError && isUnverified(result.error))) {
      // Verify-email screen with resend.
      await onSignInSuccess({ needsEmailVerification: true, user: null, email: trimmed })
      return
    }
    if (result.isError) {
      setChecking(true)
      const googleOnly = await isGoogleOnlyAccount(trimmed)
      setChecking(false)
      setError(googleOnly ? GOOGLE_ONLY : WRONG_CREDENTIALS)
      return
    }
    await onSignInSuccess({ needsEmailVerification: false, user: result.user, email: trimmed })
  }

  const forgotLink = onForgotPassword ? (
    <Pressable accessibilityRole="link" onPress={() => onForgotPassword(email.trim())} hitSlop={6} className="self-end">
      <Text style={{ fontFamily: FONT.bodySemibold, fontSize: 14, color: BRAND_PRIMARY_DARK }}>Forgot password?</Text>
    </Pressable>
  ) : (
    <Link href={{ pathname: SCREEN_FORGOT_PASSWORD, params: { email: email.trim() } }} asChild>
      <Pressable accessibilityRole="link" hitSlop={6} className="self-end">
        <Text style={{ fontFamily: FONT.bodySemibold, fontSize: 14, color: BRAND_PRIMARY_DARK }}>Forgot password?</Text>
      </Pressable>
    </Link>
  )

  const createAccount = (
    <Text style={{ fontFamily: FONT.bodySemibold, fontSize: 14, color: BRAND_PRIMARY_DARK }}>Create account</Text>
  )

  const fields = (
    <View style={{ gap: 16 }}>
      <TextField
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={(t) => {
          setEmail(t)
          setEmailError(null)
          setError(null)
        }}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={emailError}
      />
      <PasswordField
        ref={passwordRef}
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={(t) => {
          setPassword(t)
          setError(null)
        }}
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void onSubmit()}
        error={error}
      />
      {forgotLink}
    </View>
  )

  const actions = (
    <View style={{ gap: 12 }}>
      <Button loading={isLoading || checking} disabled={googleBusy} onPress={() => void onSubmit()}>
        Sign in
      </Button>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <View style={{ height: 1, flex: 1, backgroundColor: BORDER_SUBTLE }} />
        <Text style={{ fontFamily: FONT.body, fontSize: 13, color: TEXT_MUTED }}>or</Text>
        <View style={{ height: 1, flex: 1, backgroundColor: BORDER_SUBTLE }} />
      </View>
      <Button
        variant="secondary"
        loading={googleBusy}
        disabled={busy}
        onPress={() => void continueWithGoogle()}
        accessibilityLabel="Continue with Google"
      >
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <GoogleGLogo size={20} />
          <Text style={{ fontFamily: FONT.heading, fontSize: 17, letterSpacing: 0.68, color: TEXT_HEADING }}>
            Continue with Google
          </Text>
        </View>
      </Button>
      <LegalConsentText />
      <View className="flex-row flex-wrap justify-center" style={{ gap: 4 }}>
        <Text style={{ fontFamily: FONT.body, fontSize: 14, color: TEXT_MUTED }}>New to Tastyplates?</Text>
        {embedded && onSwitchToSignUp ? (
          <Pressable accessibilityRole="link" onPress={onSwitchToSignUp} hitSlop={6}>
            {createAccount}
          </Pressable>
        ) : (
          <Link href={loginScreenHref({ mode: 'signup', resume })} asChild>
            <Pressable accessibilityRole="link" hitSlop={6}>
              {createAccount}
            </Pressable>
          </Link>
        )}
      </View>
    </View>
  )

  // Actions sit right under the fields, as on Sign up.
  const content = (
    <View style={{ gap: 24 }}>
      {fields}
      {actions}
    </View>
  )

  if (embedded) return content

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: 24 }}>
        {content}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
