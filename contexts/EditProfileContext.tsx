import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useNhostClient } from '@nhost/react'

import { useAuth } from '@/hooks/useAuth'
import { invalidateOwnRestaurantUserCache } from '@/hooks/useOwnProfilePresentation'
import {
  fetchRestaurantUserById,
  updateRestaurantUserProfile,
  type RestaurantUserRow,
  type UpdateRestaurantUserProfileParams,
} from '@/services/restaurantUserService'

/**
 * Fields an Edit profile screen may write. first_name, last_name and username are fixed after
 * onboarding, and email / birthdate / gender live in Account Security, so none of them are here.
 */
export type EditProfileFieldUpdate = Pick<
  UpdateRestaurantUserProfileParams,
  'display_name' | 'about_me' | 'palates' | 'current_location' | 'hometown'
>

type EditProfileContextValue = {
  /** The signed-in user's saved profile; null until the first load finishes. */
  row: RestaurantUserRow | null
  loading: boolean
  reload: () => Promise<void>
  /** Saves one screen's field, then refreshes the profile everywhere it shows. */
  save: (update: EditProfileFieldUpdate) => Promise<void>
}

const EditProfileContext = createContext<EditProfileContextValue | null>(null)

/** Saved profile shared by the Edit profile menu and its field screens (each saves on its own). */
export function EditProfileProvider({ children }: { children: ReactNode }): JSX.Element {
  const nhost = useNhostClient()
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [row, setRow] = useState<RestaurantUserRow | null>(null)
  const [loading, setLoading] = useState(false)
  const loadedFor = useRef<string | null>(null)

  const reload = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      setRow(await fetchRestaurantUserById(userId))
      loadedFor.current = userId
    } finally {
      setLoading(false)
    }
  }, [userId])

  // Signed out or switched account: drop the old profile.
  useEffect(() => {
    if (loadedFor.current && loadedFor.current !== userId) {
      loadedFor.current = null
      setRow(null)
    }
  }, [userId])

  const save = useCallback(
    async (update: EditProfileFieldUpdate) => {
      const saved = await updateRestaurantUserProfile(update)
      setRow((prev) => ({ ...(prev ?? {}), ...saved }) as RestaurantUserRow)
      if (userId) invalidateOwnRestaurantUserCache(userId)
      await nhost.auth.refreshSession().catch(() => undefined)
    },
    [nhost.auth, userId],
  )

  const value = useMemo(() => ({ row, loading, reload, save }), [row, loading, reload, save])

  return <EditProfileContext.Provider value={value}>{children}</EditProfileContext.Provider>
}

/** Use inside the profile tab. Loads the profile the first time a screen asks for it. */
export function useEditProfile(): EditProfileContextValue {
  const ctx = useContext(EditProfileContext)
  if (!ctx) throw new Error('useEditProfile must be used within EditProfileProvider')
  const { row, loading, reload } = ctx
  useEffect(() => {
    if (!row && !loading) void reload().catch(() => undefined)
    // Only on mount / when the profile is missing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row == null])
  return ctx
}
