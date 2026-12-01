import { useCallback, useEffect, useState } from 'react'
import { Linking, Platform, Pressable, Text } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'

import { AuthCircleBadge, AuthScreen } from '@/components/auth/AuthScreen'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { BRAND_PRIMARY_DARK, TEXT_HEADING, TEXT_MUTED, TEXT_TERTIARY } from '@/constants/brand'
import { FONT } from '@/constants/typography'
import { useAuthSheet } from '@/contexts/AuthSheetContext'
import { coerceResumeHref } from '@/lib/authRoutes'
import { resetPasswordEmailDirect } from '@/lib/nhostAuthDirect'
import { firstSegmentParam } from '@/lib/routeParams'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESEND_AFTER_S = 60

/**
 * Forgot password → Reset link sent. Sends an Nhost reset email that deep-links to
 * `tastyplates://reset-password`. The same confirmation shows whether or not the account exists.
 */
export default function ForgotPasswordScreen(): JSX.Element {
  const router = useRouter()
  const { openAuthSheet } = useAuthSheet()
  const params = useLocalSearchParams<{ email?: string; resume?: string }>()
  const resume = firstSegmentParam(params.resume) || undefined

  const [email, setEmail] = useState(firstSegmentParam(params.email))
  const [emailError, setEmailError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  const backToSignIn = useCallback(() => {
    if (router.canGoBack()) router.back()
    openAuthSheet({ mode: 'signin', resume: resume ? coerceResumeHref(resume) : undefined })
  }, [openAuthSheet, resume, router])

  const send = useCallback(
    async (address: string) => {
      setBusy(true)
      try {
        // Errors (e.g. no such account) are not shown — the confirmation is the same either way.
        await resetPasswordEmailDirect(address, '/reset-password')
      } finally {
        setBusy(false)
        setSentTo(address)
        setResendIn(RESEND_AFTER_S)
      }
    },
    [],
  )

  const onSubmit = () => {
    const address = email.trim()
    if (!EMAIL_RE.test(address)) {
      setEmailError('Enter a valid email')
      return
    }
    void send(address)
  }

  const openMailApp = () => {
    const url = Platform.OS === 'ios' ? 'message:' : 'mailto:'
    void Linking.openURL(url).catch(() => undefined)
  }

  if (sentTo) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <AuthScreen
          onBack={() => setSentTo(null)}
          centered
          footer={
            <>
              <Button onPress={openMailApp}>Open mail app</Button>
              <Button variant="secondary" onPress={backToSignIn}>
                Back to sign in
              </Button>
            </>
          }
        >
          <AuthCircleBadge icon="mail" />
          <Text accessibilityRole="header" style={{ textAlign: 'center', fontFamily: FONT.heading, fontSize: 28, lineHeight: 34, color: TEXT_HEADING }}>
            Check your email
          </Text>
          <Text style={{ textAlign: 'center', fontFamily: FONT.body, fontSize: 15, lineHeight: 22.5, color: TEXT_MUTED }}>
            If there&apos;s an account for <Text style={{ fontFamily: FONT.bodyBold, color: TEXT_HEADING }}>{sentTo}</Text>, we&apos;ve sent a
            link to reset your password.
          </Text>
          <Pressable accessibilityRole="link" hitSlop={6} onPress={() => setSentTo(null)}>
            <Text style={{ fontFamily: FONT.body, fontSize: 14, color: TEXT_MUTED }}>
              Wrong email? <Text style={{ fontFamily: FONT.bodySemibold, color: BRAND_PRIMARY_DARK }}>Change it</Text>
            </Text>
          </Pressable>
          {resendIn > 0 ? (
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: FONT.body, fontSize: 13, color: TEXT_TERTIARY }}>
              Resend in 0:{String(resendIn).padStart(2, '0')}
            </Text>
          ) : (
            <Pressable accessibilityRole="button" hitSlop={6} disabled={busy} onPress={() => void send(sentTo)}>
              <Text style={{ fontFamily: FONT.bodySemibold, fontSize: 14, color: BRAND_PRIMARY_DARK }}>Resend link</Text>
            </Pressable>
          )}
        </AuthScreen>
      </>
    )
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthScreen
        onBack={backToSignIn}
        title="Reset your password"
        body="Enter the email you signed up with and we'll send you a link to set a new one."
        footer={
          <>
            <Button loading={busy} onPress={onSubmit}>
              Send reset link
            </Button>
            <Button variant="secondary" disabled={busy} onPress={backToSignIn}>
              Back to sign in
            </Button>
          </>
        }
      >
        <TextField
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t)
            setEmailError(null)
          }}
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={onSubmit}
          error={emailError}
        />
      </AuthScreen>
    </>
  )
}
