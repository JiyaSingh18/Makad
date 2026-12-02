let passed = false

export function markOnboarded(): void {
  passed = true
}

export function hasOnboardedThisSession(): boolean {
  return passed
}
