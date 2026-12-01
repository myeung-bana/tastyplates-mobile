import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CircleIconButton } from '@/components/navigation/CircleIconButton'
import { AppIcon, type AppIconName } from '@/components/ui/AppIcon'
import { BORDER_SUBTLE, SURFACE_CARD, TEXT_HEADING, TEXT_MUTED, TEXT_TERTIARY } from '@/constants/brand'
import { bottomSafePadding } from '@/constants/safeArea'
import { FONT } from '@/constants/typography'

/** Green for a met password rule (reset password). */
export const CHECK_MET = '#1F8A4C'

type AuthScreenProps = {
  /** Round back button top-left; omit to hide it. */
  onBack?: () => void
  /** Shown above the title (e.g. {@link AuthCircleBadge}). */
  badge?: ReactNode
  title?: string
  /** DM Sans 15/1.5 grey under the title. */
  body?: ReactNode
  /** Center the content block vertically (confirmation states). */
  centered?: boolean
  /** Fields and links between the title and the bottom buttons. */
  children?: ReactNode
  /** Buttons pinned to the bottom (24px sides, 40px bottom, 12px gap). */
  footer?: ReactNode
}

/**
 * Standalone auth screen (forgot / reset password): back circle, Jost title, content, and the
 * actions at the bottom of the screen. Lifts above the keyboard.
 */
export function AuthScreen({ onBack, badge, title, body, centered = false, children, footer }: AuthScreenProps): JSX.Element {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: SURFACE_CARD }}>
      <StatusBar style="dark" />
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, height: insets.top + 52 }}>
        {onBack ? <CircleIconButton icon="chevron-left" accessibilityLabel="Back" onPress={onBack} /> : null}
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <View
            style={{
              flex: 1,
              paddingHorizontal: 24,
              paddingTop: centered ? 0 : 18,
              justifyContent: centered ? 'center' : 'flex-start',
              alignItems: centered ? 'center' : 'stretch',
              gap: 16,
            }}
          >
            {badge}
            {title ? (
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={1.3}
                style={{ fontFamily: FONT.heading, fontSize: 28, lineHeight: 34, color: TEXT_HEADING, textAlign: centered ? 'center' : 'left' }}
              >
                {title}
              </Text>
            ) : null}
            {body ? (
              typeof body === 'string' ? (
                <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 22.5, color: TEXT_MUTED, textAlign: centered ? 'center' : 'left' }}>
                  {body}
                </Text>
              ) : (
                body
              )
            ) : null}
            {children}
          </View>
          {footer ? (
            <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: bottomSafePadding(insets.bottom), gap: 12 }}>{footer}</View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

/** 76px outlined circle with an icon (or any glyph) — confirmation and info states. */
export function AuthCircleBadge({ icon, children }: { icon?: AppIconName; children?: ReactNode }): JSX.Element {
  return (
    <View
      className="items-center justify-center"
      style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: BORDER_SUBTLE, marginBottom: 4 }}
    >
      {icon ? <AppIcon name={icon} size={30} color={TEXT_HEADING} /> : children}
    </View>
  )
}

/** One live password rule: green with a check when met, grey when not. */
export function PasswordCheck({ ok, label }: { ok: boolean; label: string }): JSX.Element {
  const color = ok ? CHECK_MET : TEXT_TERTIARY
  return (
    <View className="flex-row items-center" style={{ gap: 6 }} accessibilityLabel={`${label}${ok ? ', done' : ''}`}>
      <AppIcon name={ok ? 'check-circle' : 'circle'} size={15} color={color} />
      <Text style={{ fontFamily: FONT.body, fontSize: 13, color }}>{label}</Text>
    </View>
  )
}
