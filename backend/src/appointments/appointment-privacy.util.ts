export function maskPrivateAppointment<T extends { isPrivate: boolean; title: string; description: string | null }>(
  appointment: T,
  viewerId: string,
  ownerId: string | null | undefined,
): T {
  return appointment.isPrivate && (!ownerId || viewerId !== ownerId)
    ? { ...appointment, title: 'Ocupado', description: null }
    : appointment;
}

export function publicAppointment<T extends { id: string }>(appointment: T) {
  const fields = ['id', 'calendarId', 'createdById', 'title', 'description', 'startTime', 'endTime', 'allDay', 'hasConflict', 'isPrivate', 'reminderMinutesBefore', 'status', 'createdVia', 'createdAt', 'updatedAt', 'googleSyncError', 'createdBy', 'reminders', 'calendar'];
  return Object.fromEntries(fields.filter((key) => key in appointment).map((key) => [key, (appointment as any)[key]]));
}
