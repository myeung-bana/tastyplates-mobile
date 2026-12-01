import GoogleG from '@/assets/icons/google-g.svg'

/** Official four-colour Google "G" for "Continue with Google" buttons (always on a light button). */
export function GoogleGLogo({ size = 20 }: { size?: number }): JSX.Element {
  return <GoogleG width={size} height={size} accessible={false} importantForAccessibility="no" />
}
