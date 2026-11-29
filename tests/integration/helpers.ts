import type { Role } from '@prisma/client';
import { expect } from 'vitest';
import request from 'supertest';
import { createApp } from '@/app';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';

/** App Express que monta exactamente los mismos handlers que la API de Next. */
export const app = createApp();
export const api = () => request(app);
export const bearer = (token: string) => `Bearer ${token}`;

let sequence = 0;

export interface TestUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  token: string;
}

/** Crea un usuario en la BD de tests y le emite un access JWT válido. */
export async function createUser(
  role: Role = 'viewer',
  overrides: Partial<{ name: string; orgName: string; country: 'AR' | 'CN' }> = {}
): Promise<TestUser> {
  sequence += 1;
  const suffix = `${Date.now().toString(36)}${sequence.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const email = `it-${suffix}@example.com`;
  const user = await prisma.user.create({
    data: {
      email,
      name: overrides.name ?? `Test User ${suffix}`,
      role,
      orgName: overrides.orgName ?? null,
      country: overrides.country ?? (role === 'participante_cn' ? 'CN' : 'AR')
    }
  });
  const token = await signToken(
    { type: 'access', sub: user.id, email: user.email, role: user.role },
    3600
  );
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    token
  };
}

/** Emite un refresh JWT (para /auth/refresh). */
export async function refreshTokenFor(userId: string, email: string): Promise<string> {
  return signToken({ type: 'refresh', sub: userId, email }, 30 * 24 * 60 * 60);
}

/** Limpia toda la BD de tests. Llamar en `beforeAll` de cada archivo. */
export async function resetDb(): Promise<void> {
  await prisma.auditLog.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.chatChannelMember.deleteMany();
  await prisma.chatChannel.deleteMany();
  await prisma.agendaActivity.deleteMany();
  await prisma.agendaDay.deleteMany();
  await prisma.videoMeetingParticipant.deleteMany();
  await prisma.videoMeeting.deleteMany();
  await prisma.contactInteraction.deleteMany();
  await prisma.product.deleteMany();
  await prisma.missionCompany.deleteMany();
  await prisma.company.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.directive.deleteMany();
  await prisma.missionParticipant.deleteMany();
  await prisma.mission.deleteMany();
  await prisma.webhook.deleteMany();
  await prisma.user.deleteMany();
}

/** Verifica el shape de error de la API (spec 14.1). */
export function expectApiError(
  res: request.Response,
  status: number,
  code: string
): void {
  expect(res.status).toBe(status);
  expect(res.body).toHaveProperty('error');
  expect(res.body.error.code).toBe(code);
  expect(typeof res.body.error.message).toBe('string');
  expect(typeof res.body.error.message_zh).toBe('string');
}

/** Verifica la forma `{data, next_cursor, total}` de la paginación. */
export function expectPage(res: request.Response): void {
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body.data)).toBe(true);
  expect(res.body).toHaveProperty('next_cursor');
  expect(typeof res.body.total).toBe('number');
}

/** Crea una misión directamente en la BD (útil como fixture). */
export async function createMission(
  createdBy: string,
  overrides: Partial<{
    name: string;
    nameZh: string;
    status: 'draft' | 'published' | 'completed';
    cities: string[];
  }> = {}
) {
  const suffix = Math.random().toString(36).slice(2, 10);
  return prisma.mission.create({
    data: {
      name: overrides.name ?? `Misión Test ${suffix}`,
      nameZh: overrides.nameZh ?? `测试任务 ${suffix}`,
      description: 'Descripción de prueba',
      startDate: new Date('2026-11-17T00:00:00Z'),
      endDate: new Date('2026-12-01T00:00:00Z'),
      cities: overrides.cities ?? ['Shanghai', 'Beijing'],
      status: overrides.status ?? 'published',
      createdBy
    }
  });
}

/** Crea una empresa directamente en la BD (útil como fixture). */
export async function createCompany(createdBy: string, suffix = Math.random().toString(36).slice(2, 10)) {
  return prisma.company.create({
    data: {
      name: `Empresa Test ${suffix}`,
      nameZh: `测试公司 ${suffix}`,
      sector: 'Tecnología',
      country: 'CN',
      createdBy
    }
  });
}
