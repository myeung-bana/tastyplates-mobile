import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useNavigation, usePreventRemove } from '@react-navigation/native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { EditBackButton } from '@/components/profile/edit/EditBackButton'
import { Button } from '@/components/ui/Button'
import { ModalSheet } from '@/components/ui/ModalSheet'
import { BORDER_SUBTLE, BRAND_PRIMARY, SURFACE_CARD, TEXT_HEADING, TEXT_MUTED } from '@/constants/brand'
import { profileUpdateFailed } from '@/constants/messages'
import { FONT } from '@/constants/typography'
import { useHideTabBarWhileFocused } from '@/hooks/useHideTabBarWhileFocused'
import { toast } from '@/utils/toast'

type Props = {
  title: string
  description: string
  children: ReactNode
  /** False until the saved profile has loaded. */
  ready: boolean
  /** The screen's value differs from what's saved. */
  dirty: boolean
  /** The screen's value can be saved. */
  valid: boolean
  /** Writes this screen's field only. Throwing keeps the user on the screen. */
  onSave: () => Promise<void>
  /** Children manage their own scrolling (the palate grid). */
  scroll?: boolean
  /** Text above Save, e.g. "1 of 2 selected". */
  footerNote?: string
  /** Divider above the footer, for content that scrolls under it. */
  footerBorder?: boolean
}

/**
 * One Edit profile field screen, laid out like the onboarding steps: back button, "EDIT PROFILE"
 * eyebrow, title, description, the field, and a full-width Save. Leaving with unsaved changes
 * (back button, swipe or Android back) asks "Discard changes?".
 */
export function EditFieldScreen({
  title,
  description,
  children,
  ready,
  dirty,
  valid,
  onSave,
  scroll = true,
  footerNote,
  footerBorder = false,
}: Props): JSX.Element {
  const router = useRouter()
  const navigation = useNavigation()
  const insets = useSafeAreaInsets()
  useHideTabBarWhileFocused()

  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const pendingLeave = useRef<Parameters<typeof navigation.dispatch>[0] | null>(null)
  const leaveOnClose = useRef(false)
  const savedRef = useRef(false)

  usePreventRemove(dirty && !saved, ({ data }) => {
    // Just saved: the prompt may not have switched off yet, so let this leave through.
    if (savedRef.current) {
      navigation.dispatch(data.action)
      return
    }
    pendingLeave.current = data.action
    setDiscardOpen(true)
  })

  // Back to the menu once the save has gone through and the prompt is off.
  useEffect(() => {
    if (saved) router.back()
  }, [router, saved])

  const handleSave = async () => {
    if (!valid || !dirty || saving) return
    setSaving(true)
    try {
      await onSave()
      savedRef.current = true
      setSaved(true)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : profileUpdateFailed)
    } finally {
      setSaving(false)
    }
  }

  const header = (
    <View style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center" style={{ height: 52, paddingHorizontal: 20 }}>
        <EditBackButton onPress={() => router.back()} />
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 14, gap: 8 }}>
        <Text
          style={{
            fontFamily: FONT.heading,
            fontSize: 11,
            lineHeight: 14,
            letterSpacing: 2.2,
            textTransform: 'uppercase',
            color: TEXT_MUTED,
          }}
        >
          Edit profile
        </Text>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: FONT.heading, fontSize: 28, lineHeight: 34, color: TEXT_HEADING }}
        >
          {title}
        </Text>
        <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 22.5, color: TEXT_MUTED }}>
          {description}
        </Text>
      </View>
    </View>
  )

  const body = !ready ? (
    <View className="flex-1 items-center justify-center" style={{ paddingTop: 48 }}>
      <ActivityIndicator color={BRAND_PRIMARY} />
    </View>
  ) : scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: 1 }}>{children}</View>
  )

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: SURFACE_CARD }}
    >
      {header}
      {body}
      <View
        style={{
          paddingHorizontal: 24,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
          gap: 10,
          borderTopWidth: footerBorder ? 1 : 0,
          borderTopColor: BORDER_SUBTLE,
        }}
      >
        {footerNote ? (
          <Text className="text-center" style={{ fontFamily: FONT.bodyMedium, fontSize: 13, color: TEXT_MUTED }}>
            {footerNote}
          </Text>
        ) : null}
        <Button disabled={!ready || !valid || !dirty} loading={saving} onPress={() => void handleSave()}>
          Save
        </Button>
      </View>

      <ModalSheet
        visible={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onClosed={() => {
          const action = pendingLeave.current
          if (!leaveOnClose.current || !action) return
          leaveOnClose.current = false
          pendingLeave.current = null
          // iOS ignores a pop while the sheet's modal layer is still being dismissed.
          setTimeout(() => navigation.dispatch(action), 80)
        }}
        accessibilityLabel="Discard changes?"
        contentStyle={{ gap: 16 }}
      >
        <View style={{ gap: 6 }}>
          <Text
            accessibilityRole="header"
            style={{ fontFamily: FONT.heading, fontSize: 22, lineHeight: 28, color: TEXT_HEADING }}
          >
            Discard changes?
          </Text>
          <Text style={{ fontFamily: FONT.body, fontSize: 14, lineHeight: 21, color: TEXT_MUTED }}>
            Your changes on this screen haven’t been saved.
          </Text>
        </View>
        <Button
          variant="dark"
          onPress={() => {
            leaveOnClose.current = true
            setDiscardOpen(false)
          }}
        >
          Discard
        </Button>
        <Button variant="outline" onPress={() => setDiscardOpen(false)}>
          Keep editing
        </Button>
      </ModalSheet>
    </KeyboardAvoidingView>
  )
}

/** Small uppercase section label used inside field screens ("SHOW MY NAME AS"). */
export function EditFieldEyebrow({ children }: { children: string }): JSX.Element {
  return (
    <Text
      style={{
        fontFamily: FONT.heading,
        fontSize: 11,
        lineHeight: 14,
        letterSpacing: 2.2,
        textTransform: 'uppercase',
        color: TEXT_MUTED,
      }}
    >
      {children}
    </Text>
  )
}
