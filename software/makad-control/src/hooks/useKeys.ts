import { useEffect } from 'react'
import { audio } from '../lib/audio.ts'
import { robot } from '../sim/robot.ts'

function typingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function buttonTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.tagName === 'BUTTON' || target.tagName === 'A')
}

export function useKeys(): void {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if (robot.get().connectOpen && event.code !== 'Escape') return
      const typing = typingTarget(event.target)
      if (event.code === 'Space') {
        if (typing || buttonTarget(event.target)) return
        event.preventDefault()
        robot.stop()
        return
      }
      if (typing) return
      if (event.code === 'KeyW' || event.code === 'ArrowUp') {
        event.preventDefault()
        robot.setKey('f', true)
      } else if (event.code === 'KeyS' || event.code === 'ArrowDown') {
        event.preventDefault()
        robot.setKey('b', true)
      } else if (event.code === 'KeyA' || event.code === 'ArrowLeft') {
        event.preventDefault()
        robot.setKey('l', true)
      } else if (event.code === 'KeyD' || event.code === 'ArrowRight') {
        event.preventDefault()
        robot.setKey('r', true)
      }
    }
    const up = (event: KeyboardEvent) => {
      if (event.code === 'KeyW' || event.code === 'ArrowUp') robot.setKey('f', false)
      else if (event.code === 'KeyS' || event.code === 'ArrowDown') robot.setKey('b', false)
      else if (event.code === 'KeyA' || event.code === 'ArrowLeft') robot.setKey('l', false)
      else if (event.code === 'KeyD' || event.code === 'ArrowRight') robot.setKey('r', false)
    }
    const blur = () => robot.clearKeys()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  useEffect(() => {
    const unlock = () => audio.unlock()
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])
}
