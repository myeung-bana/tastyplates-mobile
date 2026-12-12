import { useEffect, useState } from 'react'
import { Text, TextInput, View } from 'react-native'

import { EditFieldScreen } from '@/components/profile/edit/EditFieldScreen'
import {
  BORDER_SUBTLE,
  BRAND_PRIMARY,
  DANGER,
  SURFACE_CARD,
  TEXT_HEADING,
  TEXT_MUTED,
  TEXT_TERTIARY,
} from '@/constants/brand'
import { FONT } from '@/constants/typography'
import { aboutMeMaxLimit } from '@/constants/validation'
import { useEditProfile } from '@/contexts/EditProfileContext'

const LINK_PATTERN = /(https?:\/\/|www\.)\S/i

/** Edit profile → Bio: plain text up to 250 characters. Save writes the bio only. */
export default function EditBioScreen(): JSX.Element {
  const { row, save } = useEditProfile()
  const saved = row?.about_me?.trim() ?? ''
  const [bio, setBio] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (row && bio === null) setBio(saved)
  }, [bio, row, saved])

  const text = bio ?? saved
  const hasLink = LINK_PATTERN.test(text)
  const tooLong = text.length > aboutMeMaxLimit

  return (
    <EditFieldScreen
      title="Your bio"
      description="A line or two about how you eat. It shows under your stats on your profile."
      ready={Boolean(row)}
      dirty={text.trim() !== saved}
      valid={!hasLink && !tooLong}
      onSave={() => save({ about_me: text.trim() })}
    >
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: FONT.bodySemibold, fontSize: 13, color: TEXT_HEADING }}>Bio</Text>
        <TextInput
          accessibilityLabel="Bio"
          value={text}
          onChangeText={setBio}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline
          maxLength={aboutMeMaxLimit}
          placeholder="What do you love to eat?"
          placeholderTextColor={TEXT_TERTIARY}
          textAlignVertical="top"
          style={{
            minHeight: 140,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: hasLink ? DANGER : focused ? BRAND_PRIMARY : BORDER_SUBTLE,
            backgroundColor: SURFACE_CARD,
            paddingVertical: 14,
            paddingHorizontal: 16,
            fontFamily: FONT.body,
            fontSize: 16,
            lineHeight: 24,
            color: TEXT_HEADING,
          }}
        />
        <View className="flex-row justify-between">
          <Text
            accessibilityLiveRegion="polite"
            style={{ fontFamily: FONT.body, fontSize: 12, color: hasLink ? DANGER : TEXT_MUTED }}
          >
            {hasLink ? 'Links aren’t allowed in your bio.' : 'Plain text, no links.'}
          </Text>
          <Text style={{ fontFamily: FONT.body, fontSize: 12, color: TEXT_MUTED }}>
            {text.length} / {aboutMeMaxLimit}
          </Text>
        </View>
      </View>
    </EditFieldScreen>
  )
}
