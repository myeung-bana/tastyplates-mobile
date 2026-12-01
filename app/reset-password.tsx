import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, View, type TextInput } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useChangePassword } from '@nhost/react'

import { AuthCircleBadge, AuthScreen, PasswordCheck } from '@/components/auth/AuthScreen'
import { Button } from '@/components/ui/Button'
import { PasswordField } from '@/components/ui/PasswordField'
import { BRAND_PRIMARY, SURFACE_CARD } from '@/constants/brand'
import { SCREEN_FORGOT_PASSWORD, SCREEN_HOME } from '@/constants/screens'
import { minimumPassword } from '@/constants/validation'
import { useAuth } from '@/hooks/useAuth'
import { clearGuestBrowseEnabled } from '@/lib/guestBrowse'
import { nhost } from '@/lib/nhost'
import { firstSegmentParam } from '@/lib/routeParams'
import { toast } from '@/utils/toast'

type LinkState = 'checking' | 'ready' | 'expired'

/**
 * Set a new password (`tastyplates://reset-password`). The reset email's link carries a
 * `refreshToken`, exchanged here for a session; an `error` (or no usable token) means the link
 * has expired. Same rules as sign-up: at least {@link minimumPassword} characters, and matching.
 */
export default function ResetPasswordScreen(): JSX.Element {
  const router = useRouter()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { changePassword, isLoading } = useChangePassword()
  const params = useLocalSearchParams<{ refreshToken?: string; error?: string }>()
  const refreshToken = firstSegmentParam(params.refreshToken)
  const linkError = firstSegmentParam(params.error)

  const [linkState, setLinkState] = useState<LinkState>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const confirmRef = useRef<TextInput>(null)
  const exchangedRef = useRef(false)

  useEffect(() => {
    if (linkError) {
      setLinkState('expired')
      return
    }
    if (authLoading) return
    if (refreshToken && !exchangedRef.current) {
      exchangedRef.current = true
      void nhost.auth
        .refreshSession(refreshToken)
        .then((res) => setLinkState(res.error ? 'expired' : 'ready'))
        .catch(() => setLinkState('expired'))
      return
    }
    if (!refreshToken) setLinkState(isAuthenticated ? 'ready' : 'expired')
  }, [authLoading, isAuthenticated, linkError, refreshToken])

  const lengthOk = password.length >= minimumPassword
  const matchOk = password.length > 0 && password === confirm
  const canSave = lengthOk && matchOk && !isLoading

  const onSave = async () => {
    if (!canSave) return
    const result = await changePassword(password)
    if (result.isError) {
      toast.error(result.error?.message ?? 'Could not save your password. Try again.')
      return
    }
    await clearGuestBrowseEnabled()
    toast.success('Password updated')
    router.replace(SCREEN_HOME)
  }

  if (linkState === 'checking') {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: SURFACE_CARD }}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator color={BRAND_PRIMARY} />
      </View>
    )
  }

  if (linkState === 'expired') {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <AuthScreen
          centered
          badge={<AuthCircleBadge icon="clock" />}
          title="This link has expired"
          body="Reset links only work for a short time. Send yourself a new one."
          footer={<Button onPress={() => router.replace(SCREEN_FORGOT_PASSWORD)}>Send a new link</Button>}
        />
      </>
    )
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthScreen
        title="Set a new password"
        footer={
          <Button disabled={!canSave} loading={isLoading} onPress={() => void onSave()}>
            Save and sign in
          </Button>
        }
      >
        <PasswordField
          label="New password"
          value={password}
          onChangeText={setPassword}
          placeholder={`At least ${minimumPassword} characters`}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <PasswordField
          ref={confirmRef}
          label="Confirm password"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Type it again"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => void onSave()}
        />
        <View style={{ gap: 8 }} accessibilityLiveRegion="polite">
          <PasswordCheck ok={lengthOk} label={`At least ${minimumPassword} characters`} />
          <PasswordCheck ok={matchOk} label="Passwords match" />
        </View>
      </AuthScreen>
    </>
  )
}
