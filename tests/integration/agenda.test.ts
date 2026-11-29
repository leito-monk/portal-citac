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

async function setup() {
  const admin = await createUser('admin');
  const viewer = await createUser('viewer');
  const mission = await createMission(admin.id, { status: 'published' });
  const draft = await createMission(admin.id, { status: 'draft' });
  const headers = { admin: bearer(admin.token), viewer: bearer(viewer.token) };
  return { admin, viewer, mission, draft, headers };
}

async function createDay(adminToken: string, missionId: string, date: string, city: string) {
  const res = await api()
    .post(`/api/v1/missions/${missionId}/agenda/days`)
    .set('Authorization', bearer(adminToken))
    .send({ date, city, title: `Día ${city}`, titleZh: `${city}日` });
  expect(res.status).toBe(201);
  return res.body.day as { id: string };
}

describe('API v1 — agenda (14.4)', () => {
  beforeAll(resetDb);

  it('POST agenda/days → solo admin, valida fecha', async () => {
    const { headers, mission } = await setup();
    const denied = await api()
      .post(`/api/v1/missions/${mission.id}/agenda/days`)
      .set('Authorization', headers.viewer)
      .send({ date: '2026-11-17', city: 'Shanghai', title: 'Día 1' });
    expectApiError(denied, 403, 'FORBIDDEN');

    const bad = await api()
      .post(`/api/v1/missions/${mission.id}/agenda/days`)
      .set('Authorization', headers.admin)
      .send({ date: '17-11-2026', city: 'Shanghai', title: 'Día 1' });
    expectApiError(bad, 400, 'VALIDATION');

    const ok = await createDay(requireToken(headers.admin), mission.id, '2026-11-17', 'Shanghai');
    expect(ok.id).toBeTruthy();
  });

  it('GET agenda devuelve días y actividades ordenadas por hora', async () => {
    const { headers, mission } = await setup();
    const day = await createDay(requireToken(headers.admin), mission.id, '2026-11-18', 'Beijing');
    for (const [startTime, title] of [
      ['16:00', 'Tarde'],
      ['09:00', 'Mañana'],
      ['12:30', 'Almuerzo']
    ]) {
      const res = await api()
        .post(`/api/v1/missions/${mission.id}/agenda/activities`)
        .set('Authorization', headers.admin)
        .send({
          dayId: day.id,
          startTime,
          endTime: startTime,
          title,
          type: 'reunion_b2b',
          city: undefined
        });
      expect(res.status).toBe(201);
    }

    const res = await api()
      .get(`/api/v1/missions/${mission.id}/agenda`)
      .set('Authorization', headers.viewer);
    expect(res.status).toBe(200);
    expect(res.body.days).toHaveLength(1);
    const times = res.body.days[0].activities.map((a: { startTime: string }) => a.startTime);
    expect(times).toEqual(['09:00', '12:30', '16:00']);
  });

  it('GET agenda de misión draft → 403 para no-admin', async () => {
    const { headers, draft } = await setup();
    const res = await api()
      .get(`/api/v1/missions/${draft.id}/agenda`)
      .set('Authorization', headers.viewer);
    expectApiError(res, 403, 'FORBIDDEN');
  });

  it('POST activities valida día de otra misión y empresa inexistente', async () => {
    const { headers, admin, mission } = await setup();
    const otherMission = await createMission(admin.id);
    const otherDay = await createDay(requireToken(headers.admin), otherMission.id, '2026-11-20', 'Shenzhen');

    const wrongDay = await api()
      .post(`/api/v1/missions/${mission.id}/agenda/activities`)
      .set('Authorization', headers.admin)
      .send({ dayId: otherDay.id, startTime: '09:00', endTime: '10:00', title: 'Acto', type: 'foro' });
    expectApiError(wrongDay, 404, 'NOT_FOUND');

    const wrongCompany = await api()
      .post(`/api/v1/missions/${mission.id}/agenda/activities`)
      .set('Authorization', headers.admin)
      .send({
        dayId: (await createDay(requireToken(headers.admin), mission.id, '2026-11-17', 'Shanghai')).id,
        startTime: '09:00',
        endTime: '10:00',
        title: 'Visita',
        type: 'visita_empresa',
        companyId: 'company-inexistente'
      });
    expectApiError(wrongCompany, 404, 'NOT_FOUND');
  });

  it('Actividad con empresa válida guarda la referencia', async () => {
    const { headers, admin, mission } = await setup();
    const company = await createCompany(admin.id);
    const day = await createDay(requireToken(headers.admin), mission.id, '2026-11-21', 'Shanghai');
    const res = await api()
      .post(`/api/v1/missions/${mission.id}/agenda/activities`)
      .set('Authorization', headers.admin)
      .send({
        dayId: day.id,
        startTime: '10:00',
        endTime: '11:00',
        title: 'Visita a empresa',
        titleZh: '企业参访',
        type: 'visita_empresa',
        companyId: company.id,
        required: true
      });
    expect(res.status).toBe(201);
    expect(res.body.activity).toMatchObject({ companyId: company.id, required: true, type: 'visita_empresa' });
  });

  it('PATCH y DELETE de días y actividades', async () => {
    const { headers, mission } = await setup();
    const day = await createDay(requireToken(headers.admin), mission.id, '2026-11-22', 'Shanghai');
    const activityRes = await api()
      .post(`/api/v1/missions/${mission.id}/agenda/activities`)
      .set('Authorization', headers.admin)
      .send({ dayId: day.id, startTime: '09:00', endTime: '10:00', title: 'Foro', type: 'foro' });
    const activityId = activityRes.body.activity.id;

    const patchedDay = await api()
      .patch(`/api/v1/missions/${mission.id}/agenda/days/${day.id}`)
      .set('Authorization', headers.admin)
      .send({ city: 'Shenzhen', titleZh: '深圳日' });
    expect(patchedDay.status).toBe(200);
    expect(patchedDay.body.day).toMatchObject({ city: 'Shenzhen', titleZh: '深圳日' });

    const patchedActivity = await api()
      .patch(`/api/v1/missions/${mission.id}/agenda/activities/${activityId}`)
      .set('Authorization', headers.admin)
      .send({ title: 'Foro actualizado', type: 'feria' });
    expect(patchedActivity.status).toBe(200);
    expect(patchedActivity.body.activity).toMatchObject({ title: 'Foro actualizado', type: 'feria' });

    const deletedActivity = await api()
      .delete(`/api/v1/missions/${mission.id}/agenda/activities/${activityId}`)
      .set('Authorization', headers.admin);
    expect(deletedActivity.status).toBe(200);
    expect(deletedActivity.body).toEqual({ deleted: true });

    const deletedDay = await api()
      .delete(`/api/v1/missions/${mission.id}/agenda/days/${day.id}`)
      .set('Authorization', headers.admin);
    expect(deletedDay.status).toBe(200);
    expect(deletedDay.body).toEqual({ deleted: true });
  });
});

/** Extrae el token del header Bearer para reutilizarlo en fixtures. */
function requireToken(header: string): string {
  return header.replace(/^Bearer /, '');
}
