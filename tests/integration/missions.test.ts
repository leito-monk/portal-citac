import { beforeAll, describe, expect, it } from 'vitest';
import {
  api,
  bearer,
  createCompany,
  createMission,
  createUser,
  expectApiError,
  expectPage,
  resetDb
} from './helpers';
import { prisma } from '@/lib/prisma';

const missionPayload = (suffix: string) => ({
  name: `Misión API ${suffix}`,
  nameZh: `API任务 ${suffix}`,
  description: 'Descripción',
  startDate: '2026-11-17',
  endDate: '2026-12-01',
  cities: ['Shanghai', 'Beijing', 'Shenzhen']
});

describe('API v1 — misiones (14.3)', () => {
  beforeAll(resetDb);

  it('POST /missions → 403 para participante', async () => {
    const participant = await createUser('participante_ar');
    const res = await api()
      .post('/api/v1/missions')
      .set('Authorization', bearer(participant.token))
      .send(missionPayload('denied'));
    expectApiError(res, 403, 'FORBIDDEN');
  });

  it('POST /missions → 201 con datos bilingües (admin)', async () => {
    const admin = await createUser('admin');
    const payload = missionPayload('created');
    const res = await api()
      .post('/api/v1/missions')
      .set('Authorization', bearer(admin.token))
      .send(payload);
    expect(res.status).toBe(201);
    expect(res.body.mission).toMatchObject({
      name: payload.name,
      nameZh: payload.nameZh,
      cities: payload.cities,
      status: 'draft'
    });
  });

  it('POST /missions valida fechas y cities → 400', async () => {
    const admin = await createUser('admin');
    const res = await api()
      .post('/api/v1/missions')
      .set('Authorization', bearer(admin.token))
      .send({ ...missionPayload('bad'), startDate: '17-11-2026', cities: [] });
    expectApiError(res, 400, 'VALIDATION');
    expect(res.body.error.details).toBeDefined();
  });

  it('PATCH /missions/:id actualiza y persiste los cambios (admin)', async () => {
    const admin = await createUser('admin');
    const viewer = await createUser('viewer');
    const mission = await createMission(admin.id, { status: 'draft' });

    const denied = await api()
      .patch(`/api/v1/missions/${mission.id}`)
      .set('Authorization', bearer(viewer.token))
      .send({ name: 'No permitido' });
    expectApiError(denied, 403, 'FORBIDDEN');

    const res = await api()
      .patch(`/api/v1/missions/${mission.id}`)
      .set('Authorization', bearer(admin.token))
      .send({
        name: 'Misión editada',
        nameZh: '已编辑考察团',
        description: 'Descripción actualizada',
        startDate: '2026-11-20',
        endDate: '2026-12-15',
        cities: ['Beijing']
      });
    expect(res.status).toBe(200);
    expect(res.body.mission).toMatchObject({
      id: mission.id,
      name: 'Misión editada',
      nameZh: '已编辑考察团',
      cities: ['Beijing']
    });

    const get = await api()
      .get(`/api/v1/missions/${mission.id}`)
      .set('Authorization', bearer(admin.token));
    expect(get.body.mission.description).toBe('Descripción actualizada');
  });

  it('GET /missions oculta drafts a no-admin y los muestra al admin', async () => {
    const admin = await createUser('admin');
    const viewer = await createUser('viewer');
    const draft = await createMission(admin.id, { status: 'draft' });
    const published = await createMission(admin.id, { status: 'published' });

    const asViewer = await api().get('/api/v1/missions').set('Authorization', bearer(viewer.token));
    expectPage(asViewer);
    const viewerIds = asViewer.body.data.map((m: { id: string }) => m.id);
    expect(viewerIds).toContain(published.id);
    expect(viewerIds).not.toContain(draft.id);

    const asAdmin = await api().get('/api/v1/missions').set('Authorization', bearer(admin.token));
    expectPage(asAdmin);
    const adminIds = asAdmin.body.data.map((m: { id: string }) => m.id);
    expect(adminIds).toContain(draft.id);
    expect(adminIds).toContain(published.id);
  });

  it('GET /missions/:id → 403 en draft para no-admin y 200 para admin', async () => {
    const admin = await createUser('admin');
    const viewer = await createUser('viewer');
    const draft = await createMission(admin.id, { status: 'draft' });
    const denied = await api()
      .get(`/api/v1/missions/${draft.id}`)
      .set('Authorization', bearer(viewer.token));
    expectApiError(denied, 403, 'FORBIDDEN');

    const ok = await api()
      .get(`/api/v1/missions/${draft.id}`)
      .set('Authorization', bearer(admin.token));
    expect(ok.status).toBe(200);
    expect(ok.body.mission.id).toBe(draft.id);
    expect(ok.body.mission).toHaveProperty('participants');
    expect(ok.body.mission).toHaveProperty('companies');
  });

  it('POST /missions/:id/publish publica y crea el canal general', async () => {
    const admin = await createUser('admin');
    const mission = await createMission(admin.id, { status: 'draft' });
    const res = await api()
      .post(`/api/v1/missions/${mission.id}/publish`)
      .set('Authorization', bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.mission.status).toBe('published');

    const channels = await prisma.chatChannel.findMany({
      where: { missionId: mission.id, type: 'general' }
    });
    expect(channels).toHaveLength(1);
    expect(channels[0].name).toBe('general');
  });

  it('POST /missions/:id/publish dos veces → 400', async () => {
    const admin = await createUser('admin');
    const mission = await createMission(admin.id, { status: 'published' });
    const res = await api()
      .post(`/api/v1/missions/${mission.id}/publish`)
      .set('Authorization', bearer(admin.token));
    expectApiError(res, 400, 'VALIDATION');
  });

  it('invite + confirm: participante pending → confirmed', async () => {
    const admin = await createUser('admin');
    const mission = await createMission(admin.id);
    const invited = await createUser('viewer', { name: 'Invitado' });

    const invite = await api()
      .post(`/api/v1/missions/${mission.id}/invite`)
      .set('Authorization', bearer(admin.token))
      .send({ email: invited.email });
    expect(invite.status).toBe(201);
    expect(invite.body.participation.status).toBe('pending');
    expect(invite.body.user.email).toBe(invited.email);

    const dup = await api()
      .post(`/api/v1/missions/${mission.id}/invite`)
      .set('Authorization', bearer(admin.token))
      .send({ email: invited.email });
    expectApiError(dup, 400, 'VALIDATION');

    const confirm = await api()
      .post(`/api/v1/missions/${mission.id}/confirm`)
      .set('Authorization', bearer(invited.token));
    expect(confirm.status).toBe(200);
    expect(confirm.body.participation.status).toBe('confirmed');
    expect(confirm.body.participation.confirmedAt).toBeTruthy();
  });

  it('GET /missions/:id/participants y /companies devuelven las relaciones', async () => {
    const admin = await createUser('admin');
    const mission = await createMission(admin.id);
    const participant = await createUser('participante_ar');
    const company = await createCompany(admin.id);
    await prisma.missionParticipant.create({
      data: { missionId: mission.id, userId: participant.id, status: 'confirmed' }
    });
    await prisma.missionCompany.create({
      data: { missionId: mission.id, companyId: company.id }
    });

    const parts = await api()
      .get(`/api/v1/missions/${mission.id}/participants`)
      .set('Authorization', bearer(participant.token));
    expect(parts.status).toBe(200);
    expect(parts.body.participants.map((p: { userId: string }) => p.userId)).toContain(participant.id);

    const companies = await api()
      .get(`/api/v1/missions/${mission.id}/companies`)
      .set('Authorization', bearer(participant.token));
    expect(companies.status).toBe(200);
    expect(companies.body.companies.map((mc: { companyId: string }) => mc.companyId)).toContain(company.id);
  });

  it('cursor pagination: limit=1 devuelve next_cursor y total', async () => {
    const admin = await createUser('admin');
    await createMission(admin.id);
    await createMission(admin.id);
    const first = await api()
      .get('/api/v1/missions?limit=1')
      .set('Authorization', bearer(admin.token));
    expectPage(first);
    expect(first.body.data).toHaveLength(1);
    expect(first.body.next_cursor).toBeTruthy();

    const second = await api()
      .get(`/api/v1/missions?limit=1&cursor=${encodeURIComponent(first.body.next_cursor)}`)
      .set('Authorization', bearer(admin.token));
    expectPage(second);
    expect(second.body.data).toHaveLength(1);
    expect(second.body.data[0].id).not.toBe(first.body.data[0].id);
  });
});
