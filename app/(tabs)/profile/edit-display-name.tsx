import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'

import { EditFieldEyebrow, EditFieldScreen } from '@/components/profile/edit/EditFieldScreen'
import { DisplayNameOptionList } from '@/components/profile/DisplayNameOptionList'
import { useEditProfile } from '@/contexts/EditProfileContext'
import {
  buildDisplayName,
  detectDisplayNameVariant,
  type DisplayNameVariant,
} from '@/lib/displayNameOptions'
import { resolveProfileAvatarSource } from '@/lib/profileAvatar'

/** Older accounts only have a display name: split it so the four options still have parts. */
function savedNameParts(first?: string | null, last?: string | null, display?: string | null) {
  const f = first?.trim() ?? ''
  const l = last?.trim() ?? ''
  if (f || l) return { firstName: f, lastName: l }
  const parts = (display ?? '').trim().split(/\s+/).filter(Boolean)
  return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') }
}

/**
 * Edit profile → Display name: the four options from onboarding step 3, built from the saved first
 * and last name (which can't be edited here). Save writes display_name only.
 */
export default function EditDisplayNameScreen(): JSX.Element {
  const { row, save } = useEditProfile()
  const { firstName, lastName } = useMemo(
    () => savedNameParts(row?.first_name, row?.last_name, row?.display_name),
    [row?.first_name, row?.last_name, row?.display_name],
  )
  const savedVariant = useMemo(
    () => detectDisplayNameVariant(firstName, lastName, row?.display_name),
    [firstName, lastName, row?.display_name],
  )
  const [variant, setVariant] = useState<DisplayNameVariant | null>(null)
  useEffect(() => {
    if (row && variant === null) setVariant(savedVariant)
  }, [row, savedVariant, variant])

  const chosen = variant ?? savedVariant
  const name = buildDisplayName(firstName, lastName, chosen)

  return (
    <EditFieldScreen
      title="Choose your display name"
      description="This is the name people see on your reviews and profile."
      ready={Boolean(row)}
      dirty={variant !== null && name !== (row?.display_name?.trim() ?? '')}
      valid={name.length > 0}
      onSave={() => save({ display_name: name })}
    >
      <View style={{ gap: 12 }}>
        <EditFieldEyebrow>Show my name as</EditFieldEyebrow>
        <DisplayNameOptionList
          firstName={firstName}
          lastName={lastName}
          value={chosen}
          onChange={setVariant}
          username={row?.username?.trim().replace(/^@/, '') || 'member'}
          avatar={resolveProfileAvatarSource(row?.avatarUrl, row?.profile_image)}
        />
      </View>
    </EditFieldScreen>
  )
}
