export function maskPrivateAppointment<T extends { isPrivate: boolean; title: string; description: string | null }>(
  appointment: T,
  viewerId: string,
  ownerId: string | null | undefined,
): T {
  return appointment.isPrivate && (!ownerId || viewerId !== ownerId)
    ? { ...appointment, title: 'Ocupado', description: null }
    : appointment;
}
