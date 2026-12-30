let last = -Infinity

// After an answer, the next date can appear under the same finger. This is true for a tap that follows within a second.
export function isDoubleTap() {
  const now = performance.now()
  if (now - last < 1000) return true
  last = now
  return false
}
