import { publicAppointment } from './appointment-privacy.util';

it('remove identificadores internos do Google e mantém erro de sincronização', () => {
  const result = publicAppointment({ id: '1', title: 'Consulta', googleEventId: 'id', googleEtag: 'etag', googleSyncedAt: new Date(), googleSyncError: 'erro' });
  expect(result).toEqual({ id: '1', title: 'Consulta', googleSyncError: 'erro' });
});
