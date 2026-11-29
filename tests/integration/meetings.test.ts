import { beforeAll, describe, expect, it } from 'vitest';
import { api, bearer, createMission, createUser, expectApiError, expectPage, resetDb } from './helpers';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/jwt';

const meetingPayload = (suffix: string) => ({
  title: `Reunión B2B ${suffix}`,
  titleZh: `商务会议 ${suffix}`,
  description: 'Presentación de productos',
  scheduledStart: '2026-11-20T10:00:00+08:00',
  scheduledEnd: '2026-11-20T11:00:00+08:00'
});

async function createMeeting(token: string, payload = meetingPayload('test')) {
  const res = await api()
    .post('/api/v1/meetings')
    .set('Authorization', bearer(token))
    .send(payload);
  expect(res.status).toBe(201);
  return res.body.meeting as { id: string; jitsiRoom: string; createdBy: string; status: string };
}

describe('API v1 — videoreuniones (14.9)', () => {
  beforeAll(resetDb);

  it('POST /meetings → 403 para viewer, 201 para participante_ar', async () => {
    const viewer = await createUser('viewer');
    const denied = await api()
      .post('/api/v1/meetings')
      .set('Authorization', bearer(viewer.token))
      .send(meetingPayload('denied'));
    expectApiError(denied, 403, 'FORBIDDEN');

    const ar = await createUser('participante_ar');
    const meeting = await createMeeting(ar.token, meetingPayload('ar'));
    expect(meeting).toMatchObject({ title: 'Reunión B2B ar', status: 'scheduled', createdBy: ar.id });
    expect(meeting.jitsiRoom).toMatch(/^citac-reunion-b2b-ar-[a-z0-9]{10}$/);
  });

  it('POST /meetings valida datetime con offset → 400', async () => {
    const ar = await createUser('participante_ar');
    const res = await api()
      .post('/api/v1/meetings')
      .set('Authorization', bearer(ar.token))
      .send({ ...meetingPayload('bad'), scheduledStart: '2026-11-20 10:00:00' });
    expectApiError(res, 400, 'VALIDATION');
  });

  it('POST /meetings con misión inexistente → 404', async () => {
    const ar = await createUser('participante_ar');
    const res = await api()
      .post('/api/v1/meetings')
      .set('Authorization', bearer(ar.token))
      .send({ ...meetingPayload('bad-mission'), missionId: 'no-existe' });
    expectApiError(res, 404, 'NOT_FOUND');
  });

  it('GET /meetings/:id → 403 para no participante; jitsiUrl para participante', async () => {
    const ar = await createUser('participante_ar');
    const other = await createUser('participante_cn', { country: 'CN' });
    const meeting = await createMeeting(ar.token);

    const denied = await api()
      .get(`/api/v1/meetings/${meeting.id}`)
      .set('Authorization', bearer(other.token));
    expectApiError(denied, 403, 'FORBIDDEN');

    const ok = await api()
      .get(`/api/v1/meetings/${meeting.id}`)
      .set('Authorization', bearer(ar.token));
    expect(ok.status).toBe(200);
    expect(ok.body.meeting.jitsiUrl).toContain(meeting.jitsiRoom);
    expect(ok.body.meeting.participants).toHaveLength(1);
  });

  it('GET /meetings filtra por creador o participante', async () => {
    const admin = await createUser('admin');
    const ar = await createUser('participante_ar');
    const cn = await createUser('participante_cn', { country: 'CN' });
    const meeting = await createMeeting(ar.token);
    await api()
      .post(`/api/v1/meetings/${meeting.id}/participants`)
      .set('Authorization', bearer(ar.token))
      .send({ userId: cn.id, role: 'presenter' });

    const own = await api().get('/api/v1/meetings').set('Authorization', bearer(cn.token));
    expectPage(own);
    expect(own.body.data.map((m: { id: string }) => m.id)).toContain(meeting.id);

    const outsider = await createUser('participante_ar');
    const none = await api().get('/api/v1/meetings').set('Authorization', bearer(outsider.token));
    expectPage(none);
    expect(none.body.data.map((m: { id: string }) => m.id)).not.toContain(meeting.id);

    const all = await api().get('/api/v1/meetings').set('Authorization', bearer(admin.token));
    expect(all.body.data.map((m: { id: string }) => m.id)).toContain(meeting.id);
  });

  it('POST /meetings/:id/participants agrega y rechaza duplicados', async () => {
    const ar = await createUser('participante_ar');
    const cn = await createUser('participante_cn', { country: 'CN' });
    const meeting = await createMeeting(ar.token);
    const res = await api()
      .post(`/api/v1/meetings/${meeting.id}/participants`)
      .set('Authorization', bearer(ar.token))
      .send({ userId: cn.id, role: 'presenter' });
    expect(res.status).toBe(201);
    expect(res.body.participant).toMatchObject({ userId: cn.id, role: 'presenter' });

    const dup = await api()
      .post(`/api/v1/meetings/${meeting.id}/participants`)
      .set('Authorization', bearer(ar.token))
      .send({ userId: cn.id });
    expectApiError(dup, 400, 'VALIDATION');
  });

  it('POST /meetings/:id/join → token temporal de 5 min y marca joinedAt', async () => {
    const ar = await createUser('participante_ar');
    const cn = await createUser('participante_cn', { country: 'CN' });
    const meeting = await createMeeting(ar.token);
    await api()
      .post(`/api/v1/meetings/${meeting.id}/participants`)
      .set('Authorization', bearer(ar.token))
      .send({ userId: cn.id });

    const res = await api()
      .post(`/api/v1/meetings/${meeting.id}/join`)
      .set('Authorization', bearer(cn.token));
    expect(res.status).toBe(200);
    expect(res.body.expiresInSeconds).toBe(300);
    // En Jitsi público el JWT interno no se envía en la URL; el enlace basta.
    expect(res.body.jitsiUrl).toContain(meeting.jitsiRoom);
    expect(res.body.jitsiUrl).not.toContain('jwt=');
    expect(res.body.token).toBeTruthy();
    const payload = await verifyToken(res.body.token);
    expect(payload).toMatchObject({
      type: 'join',
      sub: cn.id,
      meetingId: meeting.id,
      room: meeting.jitsiRoom
    });

    const participant = await prisma.videoMeetingParticipant.findUnique({
      where: { meetingId_userId: { meetingId: meeting.id, userId: cn.id } }
    });
    expect(participant?.joinedAt).toBeTruthy();
  });

  it('POST /meetings/:id/join → 403 para no participante', async () => {
    const ar = await createUser('participante_ar');
    const outsider = await createUser('participante_cn', { country: 'CN' });
    const meeting = await createMeeting(ar.token);
    const res = await api()
      .post(`/api/v1/meetings/${meeting.id}/join`)
      .set('Authorization', bearer(outsider.token));
    expectApiError(res, 403, 'FORBIDDEN');
  });

  it('POST /meetings/:id/start → estado live; /recording guarda la URL', async () => {
    const ar = await createUser('participante_ar');
    const meeting = await createMeeting(ar.token);
    const start = await api()
      .post(`/api/v1/meetings/${meeting.id}/start`)
      .set('Authorization', bearer(ar.token));
    expect(start.status).toBe(200);
    expect(start.body.meeting.status).toBe('live');

    const recording = await api()
      .post(`/api/v1/meetings/${meeting.id}/recording`)
      .set('Authorization', bearer(ar.token))
      .send({ recordingUrl: 'https:// recordings.example.com/sala-1' });
    expectApiError(recording, 400, 'VALIDATION');

    const ok = await api()
      .post(`/api/v1/meetings/${meeting.id}/recording`)
      .set('Authorization', bearer(ar.token))
      .send({ recordingUrl: 'https://recordings.example.com/sala-1' });
    expect(ok.status).toBe(200);
    expect(ok.body.meeting.recordingUrl).toBe('https://recordings.example.com/sala-1');
  });

  it('PATCH /meetings/:id y DELETE /meetings/:id → host o admin', async () => {
    const ar = await createUser('participante_ar');
    const outsider = await createUser('participante_ar');
    const meeting = await createMeeting(ar.token);

    const denied = await api()
      .patch(`/api/v1/meetings/${meeting.id}`)
      .set('Authorization', bearer(outsider.token))
      .send({ status: 'completed' });
    expectApiError(denied, 403, 'FORBIDDEN');

    const patched = await api()
      .patch(`/api/v1/meetings/${meeting.id}`)
      .set('Authorization', bearer(ar.token))
      .send({ status: 'completed' });
    expect(patched.status).toBe(200);
    expect(patched.body.meeting.status).toBe('completed');

    const removed = await api()
      .delete(`/api/v1/meetings/${meeting.id}`)
      .set('Authorization', bearer(ar.token));
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ deleted: true });
  });

  it('POST /meetings vincula misión existente', async () => {
    const admin = await createUser('admin');
    const mission = await createMission(admin.id);
    const res = await api()
      .post('/api/v1/meetings')
      .set('Authorization', bearer(admin.token))
      .send({ ...meetingPayload('mission'), missionId: mission.id });
    expect(res.status).toBe(201);
    expect(res.body.meeting.missionId).toBe(mission.id);
  });
});
