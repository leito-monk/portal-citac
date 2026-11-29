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

describe('API v1 — contactos / interacciones (14.6)', () => {
  beforeAll(resetDb);

  it('POST /contacts con solo 3 campos obligatorios → 201', async () => {
    const participant = await createUser('participante_ar');
    const company = await createCompany(participant.id);
    const res = await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(participant.token))
      .send({ companyId: company.id, type: 'reunion', summary: 'Reunión inicial B2B' });
    expect(res.status).toBe(201);
    expect(res.body.interaction).toMatchObject({
      companyId: company.id,
      type: 'reunion',
      summary: 'Reunión inicial B2B',
      followUpNeeded: false,
      userId: participant.id
    });
  });

  it('POST /contacts valida summary corto y tipo inválido → 400', async () => {
    const participant = await createUser('participante_ar');
    const company = await createCompany(participant.id);
    const badSummary = await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(participant.token))
      .send({ companyId: company.id, type: 'email', summary: 'ab' });
    expectApiError(badSummary, 400, 'VALIDATION');

    const badType = await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(participant.token))
      .send({ companyId: company.id, type: 'fax', summary: 'Resumen válido' });
    expectApiError(badType, 400, 'VALIDATION');
  });

  it('POST /contacts con empresa inexistente → 404', async () => {
    const participant = await createUser('participante_ar');
    const res = await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(participant.token))
      .send({ companyId: 'no-existe', type: 'email', summary: 'Resumen válido' });
    expectApiError(res, 404, 'NOT_FOUND');
  });

  it('POST /contacts guarda follow-up y misión', async () => {
    const participant = await createUser('participante_ar');
    const admin = await createUser('admin');
    const company = await createCompany(admin.id);
    const mission = await createMission(admin.id);
    const res = await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(participant.token))
      .send({
        companyId: company.id,
        type: 'feria',
        summary: 'Contacto en feria',
        summaryZh: '展会联系',
        missionId: mission.id,
        date: '2026-11-20',
        followUpNeeded: true,
        followUpDate: '2026-11-25',
        notes: 'Enviar propuesta'
      });
    expect(res.status).toBe(201);
    expect(res.body.interaction).toMatchObject({
      missionId: mission.id,
      summaryZh: '展会联系',
      followUpNeeded: true,
      notes: 'Enviar propuesta'
    });
  });

  it('GET /contacts → participante ve solo las suyas; admin ve todas', async () => {
    const participant = await createUser('participante_ar');
    const other = await createUser('participante_ar');
    const admin = await createUser('admin');
    const company = await createCompany(admin.id);
    await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(participant.token))
      .send({ companyId: company.id, type: 'email', summary: 'Propia' });
    await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(other.token))
      .send({ companyId: company.id, type: 'email', summary: 'Ajena' });

    const own = await api().get('/api/v1/contacts?limit=100').set('Authorization', bearer(participant.token));
    expectPage(own);
    expect(own.body.data.every((i: { userId: string }) => i.userId === participant.id)).toBe(true);

    const all = await api().get('/api/v1/contacts?limit=100').set('Authorization', bearer(admin.token));
    expectPage(all);
    expect(all.body.data.some((i: { userId: string }) => i.userId === other.id)).toBe(true);
  });

  it('GET/PATCH/DELETE /contacts/:id → 403 si no es autor ni admin', async () => {
    const owner = await createUser('participante_ar');
    const other = await createUser('participante_ar');
    const admin = await createUser('admin');
    const company = await createCompany(admin.id);
    const created = await api()
      .post('/api/v1/contacts')
      .set('Authorization', bearer(owner.token))
      .send({ companyId: company.id, type: 'telefono', summary: 'Llamada de seguimiento' });
    const id = created.body.interaction.id;

    const getDenied = await api()
      .get(`/api/v1/contacts/${id}`)
      .set('Authorization', bearer(other.token));
    expectApiError(getDenied, 403, 'FORBIDDEN');

    const patchDenied = await api()
      .patch(`/api/v1/contacts/${id}`)
      .set('Authorization', bearer(other.token))
      .send({ summary: 'Modificado' });
    expectApiError(patchDenied, 403, 'FORBIDDEN');

    const deleteDenied = await api()
      .delete(`/api/v1/contacts/${id}`)
      .set('Authorization', bearer(other.token));
    expectApiError(deleteDenied, 403, 'FORBIDDEN');

    const patched = await api()
      .patch(`/api/v1/contacts/${id}`)
      .set('Authorization', bearer(owner.token))
      .send({ followUpNeeded: true, summary: 'Llamada actualizada' });
    expect(patched.status).toBe(200);
    expect(patched.body.interaction).toMatchObject({ followUpNeeded: true, summary: 'Llamada actualizada' });

    const deleted = await api()
      .delete(`/api/v1/contacts/${id}`)
      .set('Authorization', bearer(admin.token));
    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ deleted: true });
  });
});
