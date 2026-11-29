import { beforeAll, describe, expect, it } from 'vitest';
import {
  api,
  bearer,
  createCompany,
  createMission,
  createUser,
  expectApiError,
  resetDb
} from './helpers';
import { prisma } from '@/lib/prisma';

async function setup() {
  const admin = await createUser('admin');
  const ar = await createUser('participante_ar');
  const cn = await createUser('participante_cn', { country: 'CN' });
  const unconfirmed = await createUser('participante_ar');
  const mission = await createMission(admin.id, { status: 'published' });
  await prisma.missionParticipant.createMany({
    data: [
      { missionId: mission.id, userId: ar.id, status: 'confirmed' },
      { missionId: mission.id, userId: cn.id, status: 'confirmed' },
      { missionId: mission.id, userId: unconfirmed.id, status: 'pending' }
    ]
  });
  const general = await prisma.chatChannel.create({
    data: { missionId: mission.id, name: 'general', nameZh: '通用', type: 'general', createdBy: admin.id }
  });
  return { admin, ar, cn, unconfirmed, mission, general };
}

async function sendMessage(token: string, channelId: string, body: string, replyTo?: string) {
  const res = await api()
    .post(`/api/v1/channels/${channelId}/messages`)
    .set('Authorization', bearer(token))
    .send({ body, ...(replyTo ? { replyTo } : {}) });
  expect(res.status).toBe(201);
  return res.body.message as { id: string; body: string; userId: string };
}

describe('API v1 — chat (14.10)', () => {
  beforeAll(resetDb);

  it('POST /missions/:id/channels → solo admin y companyId obligatorio', async () => {
    const { admin, ar, mission } = await setup();
    const denied = await api()
      .post(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(ar.token))
      .send({ name: 'Canal', type: 'general' });
    expectApiError(denied, 403, 'FORBIDDEN');

    const bad = await api()
      .post(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(admin.token))
      .send({ name: 'Canal empresa', type: 'company' });
    expectApiError(bad, 400, 'VALIDATION');

    const ok = await api()
      .post(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(admin.token))
      .send({ name: 'Equipo AR', nameZh: '阿根廷团队', type: 'sector', sector: 'IA' });
    expect(ok.status).toBe(201);
    expect(ok.body.channel).toMatchObject({ name: 'Equipo AR', type: 'sector', sector: 'IA' });
  });

  it('GET canales: participante confirmado ve general; pendiente no ve ninguno', async () => {
    const { ar, unconfirmed, admin, mission, general } = await setup();
    const asAr = await api()
      .get(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(ar.token));
    expect(asAr.status).toBe(200);
    expect(asAr.body.channels.map((c: { id: string }) => c.id)).toContain(general.id);

    const asUnconfirmed = await api()
      .get(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(unconfirmed.token));
    expect(asUnconfirmed.status).toBe(200);
    expect(asUnconfirmed.body.channels).toEqual([]);

    const asAdmin = await api()
      .get(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(admin.token));
    expect(asAdmin.body.channels.map((c: { id: string }) => c.id)).toContain(general.id);
  });

  it('GET canales: canal company solo con interacción (AR) o siendo dueño (CN)', async () => {
    const { admin, ar, cn, mission } = await setup();
    const company = await createCompany(cn.id);
    const companyChannel = await prisma.chatChannel.create({
      data: {
        missionId: mission.id,
        name: `Canal ${company.name}`,
        type: 'company',
        companyId: company.id,
        createdBy: admin.id
      }
    });

    const before = await api()
      .get(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(ar.token));
    expect(before.body.channels.map((c: { id: string }) => c.id)).not.toContain(companyChannel.id);

    const asOwner = await api()
      .get(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(cn.token));
    expect(asOwner.body.channels.map((c: { id: string }) => c.id)).toContain(companyChannel.id);

    await prisma.contactInteraction.create({
      data: {
        userId: ar.id,
        companyId: company.id,
        type: 'reunion',
        summary: 'Reunión con la empresa',
        date: new Date('2026-11-20T00:00:00Z')
      }
    });
    const after = await api()
      .get(`/api/v1/missions/${mission.id}/channels`)
      .set('Authorization', bearer(ar.token));
    expect(after.body.channels.map((c: { id: string }) => c.id)).toContain(companyChannel.id);
  });

  it('POST/GET mensajes: paginación en orden cronológico y replyTo válido', async () => {
    const { ar, general } = await setup();
    const first = await sendMessage(ar.token, general.id, 'Hola, equipo');
    const second = await sendMessage(ar.token, general.id, '¿Listo para mañana?', first.id);
    const badReply = await api()
      .post(`/api/v1/channels/${general.id}/messages`)
      .set('Authorization', bearer(ar.token))
      .send({ body: 'Respuesta inválida', replyTo: 'no-existe' });
    expectApiError(badReply, 400, 'VALIDATION');

    const list = await api()
      .get(`/api/v1/channels/${general.id}/messages?limit=10`)
      .set('Authorization', bearer(ar.token));
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);
    expect(typeof list.body.total).toBe('number');
    expect(list.body.data.map((m: { id: string }) => m.id)).toEqual([first.id, second.id]);
    expect(list.body.data[1].replyTo).toBe(first.id);
  });

  it('POST mensajes: participante pending → 403', async () => {
    const { unconfirmed, general } = await setup();
    const res = await api()
      .post(`/api/v1/channels/${general.id}/messages`)
      .set('Authorization', bearer(unconfirmed.token))
      .send({ body: 'No debería poder escribir' });
    expectApiError(res, 403, 'FORBIDDEN');
  });

  it('PATCH/DELETE mensajes: autor o admin; otro usuario → 403', async () => {
    const { admin, ar, general } = await setup();
    const other = await createUser('participante_ar');
    await prisma.missionParticipant.create({
      data: { missionId: general.missionId, userId: other.id, status: 'confirmed' }
    });
    const msg = await sendMessage(ar.token, general.id, 'Mensaje original');

    const denied = await api()
      .patch(`/api/v1/messages/${msg.id}`)
      .set('Authorization', bearer(other.token))
      .send({ body: 'Editado por otro' });
    expectApiError(denied, 403, 'FORBIDDEN');

    const edited = await api()
      .patch(`/api/v1/messages/${msg.id}`)
      .set('Authorization', bearer(ar.token))
      .send({ body: 'Mensaje editado' });
    expect(edited.status).toBe(200);
    expect(edited.body.message.body).toBe('Mensaje editado');
    expect(edited.body.message.editedAt).toBeTruthy();

    const deletedByAdmin = await api()
      .delete(`/api/v1/messages/${msg.id}`)
      .set('Authorization', bearer(admin.token));
    expect(deletedByAdmin.status).toBe(200);
    expect(deletedByAdmin.body).toEqual({ deleted: true });

    const list = await api()
      .get(`/api/v1/channels/${general.id}/messages`)
      .set('Authorization', bearer(ar.token));
    expect(list.body.data.find((m: { id: string }) => m.id === msg.id)).toBeUndefined();
  });

  it('POST reacciones: add/remove con emoji permitido', async () => {
    const { ar, general } = await setup();
    const msg = await sendMessage(ar.token, general.id, 'Reacciona aquí');

    const added = await api()
      .post(`/api/v1/messages/${msg.id}/reactions`)
      .set('Authorization', bearer(ar.token))
      .send({ emoji: '👍', action: 'add' });
    expect(added.status).toBe(200);
    expect(added.body.message.reactions['👍']).toContain(ar.id);

    const removed = await api()
      .post(`/api/v1/messages/${msg.id}/reactions`)
      .set('Authorization', bearer(ar.token))
      .send({ emoji: '👍', action: 'remove' });
    expect(removed.status).toBe(200);
    expect(removed.body.message.reactions['👍']).toBeUndefined();

    const badEmoji = await api()
      .post(`/api/v1/messages/${msg.id}/reactions`)
      .set('Authorization', bearer(ar.token))
      .send({ emoji: '❤️', action: 'add' });
    expectApiError(badEmoji, 400, 'VALIDATION');
  });

  it('POST /channels/:id/read crea/actualiza el estado de lectura', async () => {
    const { ar, general } = await setup();
    const msg = await sendMessage(ar.token, general.id, 'Mensaje leído');
    const res = await api()
      .post(`/api/v1/channels/${general.id}/read`)
      .set('Authorization', bearer(ar.token))
      .send({ messageId: msg.id });
    expect(res.status).toBe(200);
    expect(res.body.member).toMatchObject({ channelId: general.id, userId: ar.id, lastReadMessageId: msg.id });

    const member = await prisma.chatChannelMember.findUnique({
      where: { channelId_userId: { channelId: general.id, userId: ar.id } }
    });
    expect(member?.lastReadMessageId).toBe(msg.id);
  });

  it('POST /channels/:id/attachments valida content-type y extensión', async () => {
    const { ar, general } = await setup();
    const wrongContentType = await api()
      .post(`/api/v1/channels/${general.id}/attachments`)
      .set('Authorization', bearer(ar.token))
      .set('Content-Type', 'application/json')
      .send({ file: 'x' });
    expectApiError(wrongContentType, 400, 'VALIDATION');

    const missingFile = await api()
      .post(`/api/v1/channels/${general.id}/attachments`)
      .set('Authorization', bearer(ar.token))
      .field('foo', 'bar');
    expectApiError(missingFile, 400, 'VALIDATION');

    const badExt = await api()
      .post(`/api/v1/channels/${general.id}/attachments`)
      .set('Authorization', bearer(ar.token))
      .attach('file', Buffer.from('malware'), 'archivo.exe');
    expectApiError(badExt, 400, 'VALIDATION');
  });
});
