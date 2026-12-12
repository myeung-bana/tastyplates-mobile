import { useCallback, useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { CityPickerField } from '@/components/onboarding/CityPickerField'
import { EditFieldScreen } from '@/components/profile/edit/EditFieldScreen'
import { ProfileCityPickerOverlay } from '@/components/profile/ProfileCityPickerOverlay'
import { AppIcon } from '@/components/ui/AppIcon'
import {
  BORDER_SUBTLE,
  BRAND_PRIMARY,
  BRAND_PRIMARY_DARK,
  SURFACE_CARD,
  TEXT_HEADING,
} from '@/constants/brand'
import { FONT } from '@/constants/typography'
import { useEditProfile } from '@/contexts/EditProfileContext'
import type { ProfileCitySelection } from '@/lib/googlePlaces'
import {
  locationFromProfileSnapshot,
  locationValueToApiInput,
  selectionToLocationValue,
} from '@/lib/onboardingLocation'
import type { OnboardingLocationValue } from '@/services/onboardingService'

type Target = 'current' | 'hometown'

function locationKey(loc: OnboardingLocationValue | null): string {
  if (!loc) return ''
  return [loc.label.trim(), loc.latitude, loc.longitude, loc.googlePlaceId ?? '', loc.cmsSlug ?? ''].join('|')
}

/**
 * Edit profile → Locations: current city (required) and hometown (optional) on one screen.
 * These are profile cities only; the browse city for Home and Explore is set from the top bar.
 */
export default function EditLocationsScreen(): JSX.Element {
  const { row, save } = useEditProfile()
  const [current, setCurrent] = useState<OnboardingLocationValue | null>(null)
  const [hometown, setHometown] = useState<OnboardingLocationValue | null>(null)
  const [savedCurrent, setSavedCurrent] = useState<OnboardingLocationValue | null>(null)
  const [savedHometown, setSavedHometown] = useState<OnboardingLocationValue | null>(null)
  const [seeded, setSeeded] = useState(false)
  const [sameAsCurrent, setSameAsCurrent] = useState(false)
  const [picker, setPicker] = useState<Target | null>(null)

  useEffect(() => {
    if (!row || seeded) return
    const cur = locationFromProfileSnapshot(row.current_location)
    const home = locationFromProfileSnapshot(row.hometown)
    setCurrent(cur)
    setHometown(home)
    setSavedCurrent(cur)
    setSavedHometown(home)
    setSameAsCurrent(Boolean(cur && home && locationKey(cur) === locationKey(home)))
    setSeeded(true)
  }, [row, seeded])

  const onSelectCity = useCallback(
    (selection: ProfileCitySelection) => {
      const value = selectionToLocationValue(selection)
      if (picker === 'current') {
        setCurrent(value)
        if (sameAsCurrent) setHometown({ ...value })
      } else if (picker === 'hometown') {
        setHometown(value)
        setSameAsCurrent(false)
      }
      setPicker(null)
    },
    [picker, sameAsCurrent],
  )

  const toggleSame = useCallback(() => {
    if (sameAsCurrent) {
      setSameAsCurrent(false)
      return
    }
    if (!current) return
    setSameAsCurrent(true)
    setHometown({ ...current })
  }, [current, sameAsCurrent])

  const dirty =
    seeded &&
    (locationKey(current) !== locationKey(savedCurrent) || locationKey(hometown) !== locationKey(savedHometown))

  return (
    <>
      <EditFieldScreen
        title="Where are you, and where are you from?"
        description="Both show on your profile. The browse city for Home and Explore is set separately from the top bar."
        ready={seeded}
        dirty={dirty}
        valid={Boolean(current)}
        onSave={() =>
          save({
            current_location: locationValueToApiInput(current),
            hometown: locationValueToApiInput(hometown),
          })
        }
      >
        <View style={{ gap: 18 }}>
          <CityPickerField
            label="Current city"
            value={current?.label ?? null}
            onPress={() => setPicker('current')}
            onClear={() => {
              setCurrent(null)
              setSameAsCurrent(false)
            }}
            helper="Tap to search any city."
          />
          <CityPickerField
            label="Hometown · optional"
            icon="home"
            value={hometown?.label ?? null}
            onPress={() => setPicker('hometown')}
            onClear={() => {
              setHometown(null)
              setSameAsCurrent(false)
            }}
          />

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: sameAsCurrent, disabled: !current }}
            onPress={toggleSame}
            disabled={!current}
            className="flex-row items-center active:opacity-80"
            style={{ gap: 10, opacity: current ? 1 : 0.5 }}
          >
            <View
              className="items-center justify-center"
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                borderWidth: 1.5,
                borderColor: sameAsCurrent ? BRAND_PRIMARY : BORDER_SUBTLE,
                backgroundColor: sameAsCurrent ? BRAND_PRIMARY : SURFACE_CARD,
              }}
            >
              {sameAsCurrent ? <AppIcon name="check" size={14} color="#FFFFFF" /> : null}
            </View>
            <Text style={{ fontFamily: FONT.body, fontSize: 14, color: TEXT_HEADING }}>Same as my current city</Text>
          </Pressable>

          {hometown ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setHometown(null)
                setSameAsCurrent(false)
              }}
              hitSlop={8}
              className="self-start active:opacity-70"
            >
              <Text
                style={{
                  fontFamily: FONT.bodySemibold,
                  fontSize: 14,
                  color: BRAND_PRIMARY_DARK,
                  textDecorationLine: 'underline',
                }}
              >
                Remove hometown
              </Text>
            </Pressable>
          ) : null}
        </View>
      </EditFieldScreen>

      <ProfileCityPickerOverlay
        visible={picker !== null}
        title={picker === 'hometown' ? 'Where is your hometown' : 'Where do you currently live'}
        selectedPlaceId={picker === 'hometown' ? (hometown?.googlePlaceId ?? null) : (current?.googlePlaceId ?? null)}
        selectedCmsSlug={picker === 'hometown' ? (hometown?.cmsSlug ?? null) : (current?.cmsSlug ?? null)}
        onSelectCity={onSelectCity}
        onClose={() => setPicker(null)}
      />
    </>
  )
}
