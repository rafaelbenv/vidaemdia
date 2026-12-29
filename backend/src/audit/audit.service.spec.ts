import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuditService } from './audit.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AuditService', () => {
  let auditService: AuditService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      calendar: {
        findUnique: jest.fn(),
      },
      auditLog: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
      },
      appointment: { findMany: jest.fn().mockResolvedValue([]) },
    };

    auditService = new AuditService(mockPrisma as unknown as PrismaService);
  });

  it.each([undefined, '192.0.2.1'])('grava o IP informado ou null: %s', async (ipAddress) => {
    await auditService.log({ entityType: 'AUTH', action: 'LOGIN', details: 'login', ipAddress });
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ ipAddress: ipAddress ?? null }),
    }));
  });

  it.each(['USER', 'ADMIN'])('mascara histórico privado para não dono (%s)', async (role) => {
    const log = { entityType: 'APPOINTMENT', entityId: 'a1', action: 'UPDATE', details: 'segredo', targetCalendar: { ownerId: 'owner' }, metadata: { title: 'segredo', before: { title: 'antes', x: 1 }, after: { title: 'depois' } } };
    mockPrisma.auditLog.findMany.mockResolvedValue([log]);
    mockPrisma.appointment.findMany.mockResolvedValue([{ id: 'a1', isPrivate: true }]);
    const [result] = await auditService.findAllForUser('reader', role);
    expect(result.details).toBe('Compromisso privado atualizado.');
    expect(result.metadata).toEqual({ before: { x: 1 }, after: {} });
    expect(log.metadata.title).toBe('segredo');
  });

  it('preserva dados para o dono e compromisso público, mas mascara ausente e ligação Google', async () => {
    const base = { entityType: 'APPOINTMENT', action: 'CREATE', details: 'título', targetCalendar: { ownerId: 'owner' }, metadata: { title: 'título' } };
    const google = { entityType: 'AUTH', action: 'UPDATE', details: 'Google segredo', targetCalendar: { ownerId: 'owner' }, metadata: { googleCalendarId: 'id', googleCalendarName: 'nome', other: 1 } };
    mockPrisma.auditLog.findMany.mockResolvedValue([{ ...base, entityId: 'public' }, { ...base, entityId: 'deleted' }, google]);
    mockPrisma.appointment.findMany.mockResolvedValue([{ id: 'public', isPrivate: false }]);
    const result = await auditService.findAllForUser('reader', 'USER');
    expect(result[0].details).toBe('título');
    expect(result[1].details).toBe('Compromisso privado criado.');
    expect(result[2].details).toBe('Agenda ligada ao Google Agenda.');
    expect(result[2].metadata).toEqual({ other: 1 });
    const owner = await auditService.findAllForUser('owner', 'USER');
    expect(owner[1].details).toBe('título');
    expect(owner[2]).toEqual(google);
  });

  describe('findAllForUser', () => {
    it('oculta o e-mail da conexão Google para administrador e preserva para o autor', async () => {
      const log = { actorUserId: 'owner', entityType: 'AUTH', action: 'UPDATE', details: 'Google Agenda conectado (pessoa@example.com)', targetCalendar: null, metadata: {} };
      mockPrisma.auditLog.findMany.mockResolvedValue([log]);
      expect((await auditService.findAllForUser('admin', 'ADMIN'))[0].details).toBe('Google Agenda conectado.');
      expect((await auditService.findAllForUser('owner', 'USER'))[0].details).toBe(log.details);
      expect(log.details).toBe('Google Agenda conectado (pessoa@example.com)');
    });
    it.each(['USER', 'ADMIN'])('remove metadados Google para não donos (%s)', async (role) => {
      const metadata = { googleEventId: 'id', title: 'titulo', before: { GoogleId: 'old', title: 'antes' }, after: { googleId: 'new', nested: [{ googleToken: 'secret', keep: true }] } };
      const logs = ['public', 'private'].map((entityId) => ({ entityType: 'APPOINTMENT', entityId, action: 'UPDATE', details: 'titulo', targetCalendar: { ownerId: 'owner' }, metadata }));
      mockPrisma.auditLog.findMany.mockResolvedValue(logs);
      mockPrisma.appointment.findMany.mockResolvedValue([{ id: 'public', isPrivate: false }, { id: 'private', isPrivate: true }]);
      const result = await auditService.findAllForUser('reader', role);
      expect(result[0].metadata).toEqual({ title: 'titulo', before: { title: 'antes' }, after: { nested: [{ keep: true }] } });
      expect(result[1].metadata).toEqual({ before: {}, after: { nested: [{ keep: true }] } });
      expect((await auditService.findAllForUser('owner', role))).toEqual(logs);
      expect(metadata.googleEventId).toBe('id');
    });
    it('deve permitir acesso para o dono da agenda', async () => {
      mockPrisma.calendar.findUnique.mockResolvedValue({
        ownerId: 'u1',
        permissions: [],
      });

      const result = await auditService.findAllForUser('u1', 'USER', 'c1');

      expect(result).toEqual([]);
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { targetCalendarId: 'c1' },
        }),
      );
    });

    it('deve permitir acesso para usuário com permissão canView', async () => {
      mockPrisma.calendar.findUnique.mockResolvedValue({
        ownerId: 'outro',
        permissions: [{ id: 'p1' }],
      });

      const result = await auditService.findAllForUser('u1', 'USER', 'c1');

      expect(result).toEqual([]);
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { targetCalendarId: 'c1' },
        }),
      );
    });

    it('deve rejeitar com ForbiddenException para usuário sem acesso', async () => {
      mockPrisma.calendar.findUnique.mockResolvedValue({
        ownerId: 'outro',
        permissions: [],
      });

      await expect(auditService.findAllForUser('u1', 'USER', 'c1')).rejects.toThrow(
        ForbiddenException,
      );

      expect(mockPrisma.auditLog.findMany).not.toHaveBeenCalled();
    });

    it('deve rejeitar com NotFoundException quando a agenda não existir', async () => {
      mockPrisma.calendar.findUnique.mockResolvedValue(null);

      await expect(auditService.findAllForUser('u1', 'USER', 'c1')).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrisma.auditLog.findMany).not.toHaveBeenCalled();
    });

    it('deve permitir acesso para ADMIN sem consultar a agenda', async () => {
      const result = await auditService.findAllForUser('adm', 'ADMIN', 'c1');

      expect(result).toEqual([]);
      expect(mockPrisma.calendar.findUnique).not.toHaveBeenCalled();
      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { targetCalendarId: 'c1' },
        }),
      );
    });

    it('deve filtrar com OR contendo 3 condições quando nenhum calendarId for informado para usuário comum', async () => {
      await auditService.findAllForUser('u1', 'USER');

      expect(mockPrisma.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );

      const calledWhere = mockPrisma.auditLog.findMany.mock.calls[0][0].where;
      expect(calledWhere.OR).toHaveLength(3);
    });
  });
});
