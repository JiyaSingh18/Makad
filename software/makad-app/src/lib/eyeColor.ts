import type { Emotion } from '../types'

export function eyeColor(emotion: Emotion): string {
  switch (emotion) {
    case 'angry':
      return '#ff4b2e'
    case 'love':
      return '#ff73b3'
    case 'sad':
      return '#c6de62'
    case 'sleepy':
      return '#b5d15a'
    default:
      return '#CDF505'
  }
}

export const EYE_SWATCHES = ['#CDF505', '#7EE0FF', '#FFB020', '#FF4B2E', '#FF73B3', '#C6DE62', '#F4FFD4'] as const

export type EyeShape = 'pill' | 'round' | 'square' | 'almond'
