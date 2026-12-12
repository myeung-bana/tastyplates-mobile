import { useEffect, useRef, type ReactNode } from 'react'
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'

import { EditBackButton } from '@/components/profile/edit/EditBackButton'
import { ProfilePhotoSheet } from '@/components/profile/ProfilePhotoSheet'
import { AppIcon, type AppIconName } from '@/components/ui/AppIcon'
import { BowlIcon } from '@/components/ui/BowlIcon'
import { Button } from '@/components/ui/Button'
import {
  BORDER_SUBTLE,
  BRAND_PRIMARY,
  SURFACE_CARD,
  TEXT_HEADING,
  TEXT_MUTED,
  TEXT_TERTIARY,
} from '@/constants/brand'
import {
  SCREEN_EDIT_PROFILE_BIO,
  SCREEN_EDIT_PROFILE_DISPLAY_NAME,
  SCREEN_EDIT_PROFILE_LOCATIONS,
  SCREEN_EDIT_PROFILE_PALATES,
  SCREEN_LOGIN,
  SCREEN_PROFILE,
  SCREEN_SETTINGS_ACCOUNT_SECURITY,
} from '@/constants/screens'
import { FONT } from '@/constants/typography'
import { useEditProfile } from '@/contexts/EditProfileContext'
import { useAuth } from '@/hooks/useAuth'
import { useHideTabBarWhileFocused } from '@/hooks/useHideTabBarWhileFocused'
import { useProfilePhotoChange } from '@/hooks/useProfilePhotoChange'
import { labelForPalateKey } from '@/lib/palateLabels'
import { resolveProfileAvatarSource } from '@/lib/profileAvatar'
import { palateKeysFromProfile } from '@/lib/profilePalateKeys'
import { normalizeLegacyProfileAvatar } from '@/services/restaurantUserService'

/** "Toronto, Ontario, Canada" → "Toronto" for the one-line card value. */
function cityName(label: string | null | undefined): string {
  return label?.split(',')[0]?.trim() ?? ''
}

/**
 * Edit profile menu: avatar (opens Change photo) and one card per field. Each card opens its own
 * screen that saves just that field, so nothing waits to be saved here — no Cancel or Done.
 */
export default function EditProfileScreen(): JSX.Element {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { isAuthenticated, loading: authLoading, user } = useAuth()
  useHideTabBarWhileFocused()
  const { row, loading, reload } = useEditProfile()
  const photo = useProfilePhotoChange(user?.id, () => void reload())

  // `?open=palates` (a restaurant's "Set your palates") goes straight on to Palates.
  const { open } = useLocalSearchParams<{ open?: string }>()
  const openedRef = useRef(false)
  useEffect(() => {
    if (!row || open !== 'palates' || openedRef.current) return
    openedRef.current = true
    router.push(SCREEN_EDIT_PROFILE_PALATES)
  }, [open, router, row])

  if (!authLoading && !isAuthenticated) return <Redirect href={SCREEN_LOGIN} />

  const goBack = () => {
    if (router.canGoBack()) router.back()
    else router.replace(SCREEN_PROFILE)
  }

  const avatarUrl = row ? normalizeLegacyProfileAvatar(row.avatarUrl, row.profile_image) : null
  const avatarSource = photo.pendingUri ? { uri: photo.pendingUri } : resolveProfileAvatarSource(avatarUrl)
  const displayName = row?.display_name?.trim() || 'Add your name'
  const handle = row?.username?.trim().replace(/^@/, '') ?? ''
  const bio = row?.about_me?.trim() ?? ''
  const palates = row ? palateKeysFromProfile(row.palates).map(labelForPalateKey).filter(Boolean) : []
  const current = cityName(row?.current_location?.label)
  const hometown = cityName(row?.hometown?.label)
  const locations = current ? (hometown ? `${current} · From ${hometown}` : current) : ''

  return (
    <View style={{ flex: 1, backgroundColor: SURFACE_CARD }}>
      <View style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center" style={{ height: 52, paddingHorizontal: 20 }}>
          <EditBackButton onPress={goBack} />
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            className="flex-1 text-center"
            style={{ fontFamily: FONT.heading, fontSize: 17, color: TEXT_HEADING }}
          >
            Edit profile
          </Text>
          <View style={{ width: 44 }} />
        </View>
      </View>

      {!row ? (
        <View className="flex-1 items-center justify-center" style={{ gap: 14, paddingHorizontal: 24 }}>
          {loading ? (
            <ActivityIndicator color={BRAND_PRIMARY} size="large" />
          ) : (
            <>
              <Text style={{ fontFamily: FONT.body, fontSize: 15, color: TEXT_MUTED, textAlign: 'center' }}>
                Couldn’t load your profile.
              </Text>
              <Button variant="outline" size="md" onPress={() => void reload().catch(() => undefined)}>
                Try again
              </Button>
            </>
          )}
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center" style={{ paddingTop: 16, paddingBottom: 22, gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              onPress={photo.openSheet}
              disabled={photo.uploading}
              className="active:opacity-90"
            >
              <Image
                source={avatarSource}
                style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: BORDER_SUBTLE }}
              />
              {photo.uploading ? (
                <View
                  className="absolute items-center justify-center"
                  style={{ inset: 0, borderRadius: 52, backgroundColor: 'rgba(49,52,63,0.35)' }}
                >
                  <ActivityIndicator color="#FFFFFF" />
                </View>
              ) : null}
              <View
                className="absolute items-center justify-center"
                style={{
                  right: -2,
                  bottom: -2,
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  borderWidth: 3,
                  borderColor: SURFACE_CARD,
                  backgroundColor: BRAND_PRIMARY,
                }}
              >
                <AppIcon name="camera" size={14} color="#FFFFFF" />
              </View>
            </Pressable>
            <Text
              numberOfLines={1}
              style={{ fontFamily: FONT.heading, fontSize: 24, lineHeight: 30, color: TEXT_HEADING, paddingHorizontal: 24 }}
            >
              {displayName}
            </Text>
          </View>

          <View style={{ paddingHorizontal: 20, gap: 12 }}>
            <MenuCard
              icon={<AppIcon name="user" size={22} color={TEXT_HEADING} />}
              title="Display name"
              value={row.display_name?.trim() || 'Add your name'}
              onPress={() => router.push(SCREEN_EDIT_PROFILE_DISPLAY_NAME)}
            />
            <MenuCard
              icon={<AppIcon name="at-sign" size={22} color={TEXT_HEADING} />}
              title="Username"
              value={`@${handle || 'member'} · can’t be changed`}
            />
            <MenuCard
              icon={<AppIcon name="edit-2" size={22} color={TEXT_HEADING} />}
              title="Bio"
              value={bio || 'Add a short bio'}
              onPress={() => router.push(SCREEN_EDIT_PROFILE_BIO)}
            />
            <MenuCard
              icon={<BowlIcon size={22} color={TEXT_HEADING} />}
              title="Palates"
              value={palates.length ? palates.join(' ') : 'Choose 2 cuisines'}
              onPress={() => router.push(SCREEN_EDIT_PROFILE_PALATES)}
            />
            <MenuCard
              icon={<AppIcon name="map-pin" size={22} color={TEXT_HEADING} />}
              title="Locations"
              value={locations || 'Add your city'}
              onPress={() => router.push(SCREEN_EDIT_PROFILE_LOCATIONS)}
            />
          </View>

          <Text
            style={{
              marginTop: 18,
              paddingHorizontal: 20,
              fontFamily: FONT.body,
              fontSize: 12,
              lineHeight: 18,
              color: TEXT_MUTED,
            }}
          >
            Email, birthdate and gender live in{' '}
            <Text
              accessibilityRole="link"
              onPress={() => router.push(SCREEN_SETTINGS_ACCOUNT_SECURITY)}
              style={{ textDecorationLine: 'underline' }}
            >
              Settings → Account Security
            </Text>
          </Text>
        </ScrollView>
      )}

      <ProfilePhotoSheet
        visible={photo.sheetOpen}
        avatarUrl={avatarUrl}
        hasCustomPhoto={Boolean(avatarUrl)}
        onTakePhoto={photo.takePhoto}
        onChooseLibrary={photo.chooseLibrary}
        onRemove={photo.removePhoto}
        onClose={photo.closeSheet}
      />
    </View>
  )
}

/** One Edit profile card: icon circle, title over the current value, chevron (or lock when fixed). */
function MenuCard({
  icon,
  title,
  value,
  onPress,
}: {
  icon: ReactNode
  title: string
  value: string
  onPress?: () => void
}): JSX.Element {
  const content = (
    <>
      <View
        className="items-center justify-center"
        style={{
          width: 52,
          height: 52,
          borderRadius: 26,
          borderWidth: 2,
          borderColor: BORDER_SUBTLE,
          backgroundColor: SURFACE_CARD,
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={{ fontFamily: FONT.heading, fontSize: 16, color: TEXT_HEADING }}>{title}</Text>
        <Text numberOfLines={1} ellipsizeMode="tail" style={{ fontFamily: FONT.body, fontSize: 13, color: TEXT_MUTED }}>
          {value}
        </Text>
      </View>
      <AppIcon
        name={(onPress ? 'chevron-right' : 'lock') as AppIconName}
        size={18}
        color={onPress ? TEXT_HEADING : TEXT_TERTIARY}
      />
    </>
  )
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: BORDER_SUBTLE,
    backgroundColor: SURFACE_CARD,
  }
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${title}, ${value}`} style={style}>
        {content}
      </View>
    )
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${value}`}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      className="active:opacity-80"
      style={style}
    >
      {content}
    </Pressable>
  )
}
