export const publicCalendarSelect = {
  id: true, ownerId: true, type: true, name: true, description: true,
  color: true, createdAt: true, updatedAt: true,
} as const;

export function publicCalendar<T extends Record<keyof typeof publicCalendarSelect, any>>(calendar: T) {
  return Object.fromEntries(Object.keys(publicCalendarSelect).map((key) => [key, calendar[key]]));
}
