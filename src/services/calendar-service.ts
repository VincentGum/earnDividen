import { CONFIG } from './config'
import * as mock from './mock/mock-calendar'
import type { CalendarEvent } from '@/models/holding'

export async function getCalendarEvents(year: number, month: number): Promise<CalendarEvent[]> {
  if (CONFIG.USE_MOCK) return mock.getCalendarEvents(year, month)
  throw new Error('Real API not implemented')
}
