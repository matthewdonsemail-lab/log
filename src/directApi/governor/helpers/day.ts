import { GOVERNOR_DAILY_CAP, GOVERNOR_DAILY_CAPS, GOVERNOR_HOURLY_CAP, GOVERNOR_HOURLY_CAPS } from '../types'

export function governorDay(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function governorDailyCap(platform = '', env: NodeJS.ProcessEnv = process.env): number {
  return Number(env.FBK_GOVERNOR_DAILY) || (GOVERNOR_DAILY_CAPS[platform] ?? GOVERNOR_DAILY_CAP)
}

export function governorHourlyCap(platform = '', env: NodeJS.ProcessEnv = process.env): number {
  return Number(env.FBK_GOVERNOR_HOURLY) || (GOVERNOR_HOURLY_CAPS[platform] ?? GOVERNOR_HOURLY_CAP)
}
