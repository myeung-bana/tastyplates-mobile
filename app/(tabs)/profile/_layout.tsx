import { Stack } from 'expo-router'

import { EditProfileProvider } from '@/contexts/EditProfileContext'

/** Profile tab — stack stays inside the tabs shell so bottom nav stays visible (`correction`/UX). */
export default function ProfileTabStackLayout() {
  return (
    <EditProfileProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: '#ffffff' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="edit" options={{ headerShown: false }} />
        <Stack.Screen name="edit-palates" options={{ headerShown: false }} />
        <Stack.Screen name="edit-display-name" options={{ headerShown: false }} />
        <Stack.Screen name="edit-bio" options={{ headerShown: false }} />
        <Stack.Screen name="edit-locations" options={{ headerShown: false }} />
        <Stack.Screen name="[userId]" />
      </Stack>
    </EditProfileProvider>
  )
}
