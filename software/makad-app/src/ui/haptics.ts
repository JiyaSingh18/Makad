import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

export async function haptic(enabled: boolean, kind: 'light' | 'medium' | 'select' = 'light'): Promise<void> {
  if (!enabled || Platform.OS === 'web') return
  try {
    if (kind === 'select') {
      await Haptics.selectionAsync()
      return
    }
    await Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light)
  } catch {
    /* haptics are optional */
  }
}
