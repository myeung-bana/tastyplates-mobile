import { Pressable } from 'react-native'
import * as Haptics from 'expo-haptics'

import { AppIcon } from '@/components/ui/AppIcon'
import { BORDER_SUBTLE, SURFACE_CARD, TEXT_HEADING } from '@/constants/brand'

/** 44px round back button used by Edit profile and its field screens (onboarding style). */
export function EditBackButton({
  onPress,
  accessibilityLabel = 'Go back',
}: {
  onPress: () => void
  accessibilityLabel?: string
}): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      onPress={() => {
        void Haptics.selectionAsync()
        onPress()
      }}
      className="items-center justify-center active:opacity-80"
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: BORDER_SUBTLE,
        backgroundColor: SURFACE_CARD,
      }}
    >
      <AppIcon name="chevron-left" size={20} color={TEXT_HEADING} />
    </Pressable>
  )
}
