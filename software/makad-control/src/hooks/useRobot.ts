import { useSyncExternalStore } from 'react'
import { robot } from '../sim/robot.ts'
import type { RobotSnapshot } from '../types.ts'

export function useRobot(): RobotSnapshot {
  return useSyncExternalStore(robot.subscribe, robot.get, robot.get)
}
