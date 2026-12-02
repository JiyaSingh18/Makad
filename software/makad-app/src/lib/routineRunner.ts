import type { Routine, RoutineStep } from './routines'
import { robot } from '../sim/robot'

let token = 0

export function cancelRoutine(): void {
  token += 1
}

function wait(ms: number, id: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    const poll = setInterval(() => {
      if (token !== id) {
        clearTimeout(timer)
        clearInterval(poll)
        resolve()
      }
    }, 40)
    setTimeout(() => clearInterval(poll), ms + 20)
  })
}

async function perform(step: RoutineStep, id: number): Promise<void> {
  if (token !== id) return
  switch (step.type) {
    case 'look':
      robot.setHead({ yaw: step.yaw, pitch: step.pitch, roll: step.roll })
      await wait(450, id)
      return
    case 'move':
      robot.burst(step.linear, 0, step.seconds)
      await wait(step.seconds * 1000 + 80, id)
      return
    case 'turn':
      robot.burst(0, step.dir === 'left' ? 1.3 : -1.3, 0.7)
      await wait(780, id)
      return
    case 'emote':
      robot.setEmotion(step.emotion)
      await wait(350, id)
      return
    case 'beep':
      robot.beep(step.beep)
      await wait(280, id)
      return
    case 'wait':
      await wait(step.seconds * 1000, id)
      return
    case 'mode':
      if (step.mode === 'come_here') robot.comeHere()
      else if (step.mode === 'follow') robot.follow()
      else if (step.mode === 'dance') robot.dance()
      else if (step.mode === 'patrol') robot.patrol()
      else robot.stop()
      await wait(200, id)
      return
    default: {
      const never: never = step
      return never
    }
  }
}

export async function runRoutine(routine: Routine, onStep: (index: number | null) => void): Promise<void> {
  const id = ++token
  for (let i = 0; i < routine.steps.length; i++) {
    if (token !== id) break
    onStep(i)
    await perform(routine.steps[i], id)
  }
  if (token === id) onStep(null)
}
