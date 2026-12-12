import { useCallback, useEffect, useMemo, useState } from 'react'
import { ScrollView } from 'react-native'

import { EditFieldScreen } from '@/components/profile/edit/EditFieldScreen'
import { PalateIconGrid } from '@/components/onboarding/PalateIconGrid'
import { palateLimit } from '@/constants/validation'
import { useEditProfile } from '@/contexts/EditProfileContext'
import { palateKeysFromProfile } from '@/lib/profilePalateKeys'

/**
 * Edit profile → Palates: the onboarding step 5 cuisine grid, pre-set to the saved two.
 * Save is enabled at exactly two and writes both.
 */
export default function EditPalatesScreen(): JSX.Element {
  const { row, save } = useEditProfile()
  const savedKeys = useMemo(() => (row ? palateKeysFromProfile(row.palates) : []), [row])
  const [selected, setSelected] = useState<Set<string> | null>(null)
  useEffect(() => {
    if (row && selected === null) setSelected(new Set(savedKeys))
  }, [row, savedKeys, selected])

  const current = selected ?? new Set(savedKeys)

  const toggle = useCallback((key: string) => {
    setSelected((prev) => {
      const next = new Set(prev ?? [])
      if (next.has(key)) next.delete(key)
      else if (next.size < palateLimit) next.add(key)
      return next
    })
  }, [])

  const dirty = [...current].sort().join() !== [...savedKeys].sort().join()

  return (
    <EditFieldScreen
      title={`Select ${palateLimit} cuisines you grew up with`}
      description="These set the group score you see on every restaurant."
      ready={Boolean(row)}
      dirty={dirty}
      valid={current.size === palateLimit}
      onSave={() => save({ palates: Array.from(current) })}
      scroll={false}
      footerNote={`${current.size} of ${palateLimit} selected`}
      footerBorder
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 22, paddingHorizontal: 20, paddingBottom: 16 }}
      >
        <PalateIconGrid selected={current} onToggle={toggle} />
      </ScrollView>
    </EditFieldScreen>
  )
}
