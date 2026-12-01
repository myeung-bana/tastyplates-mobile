/**
 * Bottom padding that clears the iPhone home indicator and Android's navigation / gesture bar:
 * the device's bottom safe-area inset plus breathing room. With Android edge-to-edge the inset is
 * the nav bar height (≈48 for 3-button, ≈16–24 for gestures), so buttons are never covered.
 */
export function bottomSafePadding(insetBottom: number, extra = 24): number {
  return Math.max(insetBottom, 0) + extra
}
