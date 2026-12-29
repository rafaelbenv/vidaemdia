import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

function withoutGoogleFields(value: any): any {
  if (Array.isArray(value)) return value.map(withoutGoogleFields);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !key.toLowerCase().startsWith('google'))
    .map(([key, nested]) => [key, withoutGoogleFields(nested)]));
}

export interface CreateAuditLogInput {
  actorUserId?: string;
  targetCalendarId?: string;
  entityType: 'APPOINTMENT' | 'PERMISSION' | 'AUTH' | 'RBAC' | 'CHATBOT';
  entityId?: string;
  action: 'CREATE' | 'UPDATE' | 'CANCEL' | 'ACCESS_DENIED' | 'LOGIN' | 'BOT_COMMAND';
  details: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(input: CreateAuditLogInput) {
    return this.prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        targetCalendarId: input.targetCalendarId ?? null,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        action: input.action,
        details: input.details,
        metadata: input.metadata ?? {},
        ipAddress: input.ipAddress ?? null,
      },
    });
  }

  async findAllForUser(userId: string, role: string, calendarId?: string) {
    const where: any = {};

    if (calendarId) {
      if (role !== 'ADMIN') {
        const calendar = await this.prisma.calendar.findUnique({
          where: { id: calendarId },
          select: {
            ownerId: true,
            permissions: { where: { granteeUserId: userId, canView: true }, select: { id: true } },
          },
        });
        if (!calendar) {
          throw new NotFoundException('Agenda não encontrada');
        }
        if (calendar.ownerId !== userId && calendar.permissions.length === 0) {
          throw new ForbiddenException('Você não tem acesso ao histórico desta agenda');
        }
      }
      where.targetCalendarId = calendarId;
    } else if (role !== 'ADMIN') {
      where.OR = [
        { actorUserId: userId },
        { targetCalendar: { ownerId: userId } },
        {
          targetCalendar: {
            permissions: {
              some: { granteeUserId: userId, canView: true },
            },
          },
        },
      ];
    }

    const logs = await this.prisma.auditLog.findMany({
      where,
      include: {
        actorUser: {
          select: { id: true, name: true, email: true, role: true },
        },
        targetCalendar: {
          select: { id: true, name: true, type: true, ownerId: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const ids = logs.filter((log) => log.entityType === 'APPOINTMENT' && log.entityId)
      .map((log) => log.entityId as string);
    const appointments = ids.length ? await this.prisma.appointment.findMany({
      where: { id: { in: ids } }, select: { id: true, isPrivate: true },
    }) : [];
    const byId = new Map(appointments.map((appointment) => [appointment.id, appointment]));

    return logs.map((log) => {
      if (log.entityType === 'AUTH' && log.action === 'UPDATE'
        && log.actorUserId !== userId && log.details.startsWith('Google Agenda conectado (')) {
        return { ...log, details: 'Google Agenda conectado.', metadata: withoutGoogleFields(log.metadata) };
      }
      if (log.targetCalendar?.ownerId === userId) return log;
      const googleCalendarLink = log.entityType === 'AUTH' && log.action === 'UPDATE'
        && log.metadata && typeof log.metadata === 'object' && 'googleCalendarId' in log.metadata;
      const metadata = log.metadata && typeof log.metadata === 'object' && !Array.isArray(log.metadata)
        ? withoutGoogleFields(log.metadata) as Record<string, any> : {};
      if (log.entityType === 'APPOINTMENT' && (!log.entityId || !byId.has(log.entityId) || byId.get(log.entityId)?.isPrivate)) {
        delete metadata.title;
        for (const key of ['before', 'after']) {
          if (metadata[key] && typeof metadata[key] === 'object' && !Array.isArray(metadata[key])) {
            metadata[key] = { ...metadata[key] };
            delete metadata[key].title;
          }
        }
        const action = log.action === 'CREATE' ? 'criado' : log.action === 'CANCEL' ? 'cancelado' : 'atualizado';
        return { ...log, details: `Compromisso privado ${action}.`, metadata };
      }
      if (googleCalendarLink) {
        return { ...log, details: 'Agenda ligada ao Google Agenda.', metadata };
      }
      return { ...log, metadata: withoutGoogleFields(log.metadata) };
    });
  }
}

