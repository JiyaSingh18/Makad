import { useSyncExternalStore } from 'react'
import { robot } from '../sim/robot'
import type { RobotSnapshot } from '../types'

export function useRobot(): RobotSnapshot {
  return useSyncExternalStore(robot.subscribe, robot.get, robot.getServerSnapshot)
}

export { robot }
