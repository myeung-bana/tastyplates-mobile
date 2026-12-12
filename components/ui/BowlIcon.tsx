import Svg, { Path } from 'react-native-svg'

/** Bowl outline in the Feather stroke style (Feather has no bowl). Used for "Palates". */
export function BowlIcon({ size = 22, color = '#31343F' }: { size?: number; color?: string }): JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 11h18a9 9 0 0 1-18 0Z" />
      <Path d="M8 20h8" />
      <Path d="M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5" />
    </Svg>
  )
}
