import type { Emotion } from '../types.ts'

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
