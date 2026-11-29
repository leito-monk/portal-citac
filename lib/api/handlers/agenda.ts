import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, wrap, type Handler } from '../helpers';
import {
  activityCreateSchema,
  activityUpdateSchema,
  agendaDayCreateSchema,
  agendaDayUpdateSchema
} from '@/lib/schemas';
import { logAudit } from '@/lib/audit';
import { sortActivities } from '@/lib/agenda';

async function getMissionOrThrow(missionId: string) {
  const mission = await prisma.mission.findUnique({ where: { id: missionId } });
  if (!mission) throw Errors.notFound('Mission');
  return mission;
}

function assertAdmin(user: { role: string } | null) {
  if (!user) throw Errors.unauthorized();
  if (user.role !== 'admin') throw Errors.forbidden();
}

/** GET /missions/:id/agenda — días + actividades ordenadas por hora. */
export const getAgenda: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const missionId = ctx.params.id as string;
  const mission = await getMissionOrThrow(missionId);
  if (mission.status !== 'published' && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const days = await prisma.agendaDay.findMany({
    where: { missionId },
    include: {
      activities: {
        include: {
          company: { select: { id: true, name: true, nameZh: true } },
          videoMeeting: {
            select: { id: true, title: true, titleZh: true, jitsiRoom: true, scheduledStart: true, status: true }
          }
        },
        orderBy: { startTime: 'asc' }
      }
    },
    orderBy: { date: 'asc' }
  });

  return Response.json({
    days: days.map((d) => ({
      ...d,
      activities: sortActivities(
        d.activities.map((a) => ({ ...a, start_time: a.startTime }))
      ).map(({ start_time, ...a }) => a)
    }))
  });
};

/** POST /missions/:id/agenda/days — crea un día (admin). */
export const createDay: Handler = async (req, ctx) => {
  assertAdmin(ctx.user);
  const missionId = ctx.params.id as string;
  await getMissionOrThrow(missionId);
  const body = await parseBody(req, agendaDayCreateSchema);

  const day = await prisma.agendaDay.create({
    data: {
      missionId,
      date: new Date(body.date + 'T00:00:00Z'),
      city: body.city,
      title: body.title,
      titleZh: body.titleZh ?? null,
      notes: body.notes ?? null,
      notesZh: body.notesZh ?? null
    }
  });

  await logAudit(ctx.user!.id, 'agenda.day.created', 'agendaDay', day.id);
  return Response.json({ day }, { status: 201 });
};

/** PATCH /missions/:id/agenda/days/:dayId — actualiza un día (admin). */
export const updateDay: Handler = async (req, ctx) => {
  assertAdmin(ctx.user);
  const id = ctx.params.dayId as string;
  const body = await parseBody(req, agendaDayUpdateSchema);

  const existing = await prisma.agendaDay.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Agenda day');

  const data: Record<string, unknown> = {};
  if (body.date !== undefined) data.date = new Date(body.date + 'T00:00:00Z');
  if (body.city !== undefined) data.city = body.city;
  if (body.title !== undefined) data.title = body.title;
  if (body.titleZh !== undefined) data.titleZh = body.titleZh;
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.notesZh !== undefined) data.notesZh = body.notesZh;

  const day = await prisma.agendaDay.update({ where: { id }, data });
  await logAudit(ctx.user!.id, 'agenda.day.updated', 'agendaDay', id);
  return Response.json({ day });
};

/** DELETE /missions/:id/agenda/days/:dayId — elimina un día y sus actividades (admin). */
export const deleteDay: Handler = async (req, ctx) => {
  assertAdmin(ctx.user);
  const id = ctx.params.dayId as string;
  const existing = await prisma.agendaDay.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Agenda day');

  await prisma.agendaDay.delete({ where: { id } });
  await logAudit(ctx.user!.id, 'agenda.day.deleted', 'agendaDay', id);
  return Response.json({ deleted: true });
};

/** POST /missions/:id/agenda/activities — crea una actividad (admin). */
export const createActivity: Handler = async (req, ctx) => {
  assertAdmin(ctx.user);
  const missionId = ctx.params.id as string;
  await getMissionOrThrow(missionId);
  const body = await parseBody(req, activityCreateSchema);

  const day = await prisma.agendaDay.findUnique({ where: { id: body.dayId } });
  if (!day) throw Errors.notFound('Agenda day');
  if (day.missionId !== missionId) throw Errors.notFound('Agenda day');

  if (body.companyId) {
    const company = await prisma.company.findUnique({ where: { id: body.companyId } });
    if (!company) throw Errors.notFound('Company');
  }

  const activity = await prisma.agendaActivity.create({
    data: {
      agendaDayId: day.id,
      startTime: body.startTime,
      endTime: body.endTime,
      title: body.title,
      titleZh: body.titleZh ?? null,
      description: body.description ?? null,
      descriptionZh: body.descriptionZh ?? null,
      location: body.location ?? null,
      locationZh: body.locationZh ?? null,
      type: body.type,
      companyId: body.companyId ?? null,
      required: body.required ?? false,
      notes: body.notes ?? null,
      notesZh: body.notesZh ?? null,
      videoMeetingId: body.videoMeetingId ?? null
    }
  });

  await logAudit(ctx.user!.id, 'agenda.activity.created', 'agendaActivity', activity.id);
  return Response.json({ activity }, { status: 201 });
};

/** PATCH /missions/:id/agenda/activities/:activityId — actualiza una actividad (admin). */
export const updateActivity: Handler = async (req, ctx) => {
  assertAdmin(ctx.user);
  const id = ctx.params.activityId as string;
  const body = await parseBody(req, activityUpdateSchema);

  const existing = await prisma.agendaActivity.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Agenda activity');

  const data: Record<string, unknown> = {};
  if (body.startTime !== undefined) data.startTime = body.startTime;
  if (body.endTime !== undefined) data.endTime = body.endTime;
  if (body.title !== undefined) data.title = body.title;
  if (body.titleZh !== undefined) data.titleZh = body.titleZh;
  if (body.description !== undefined) data.description = body.description;
  if (body.descriptionZh !== undefined) data.descriptionZh = body.descriptionZh;
  if (body.location !== undefined) data.location = body.location;
  if (body.locationZh !== undefined) data.locationZh = body.locationZh;
  if (body.type !== undefined) data.type = body.type;
  if (body.companyId !== undefined) data.companyId = body.companyId;
  if (body.required !== undefined) data.required = body.required;
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.notesZh !== undefined) data.notesZh = body.notesZh;
  if (body.videoMeetingId !== undefined) data.videoMeetingId = body.videoMeetingId;

  const activity = await prisma.agendaActivity.update({ where: { id }, data });
  await logAudit(ctx.user!.id, 'agenda.activity.updated', 'agendaActivity', id);
  return Response.json({ activity });
};

/** DELETE /missions/:id/agenda/activities/:activityId — elimina una actividad (admin). */
export const deleteActivity: Handler = async (req, ctx) => {
  assertAdmin(ctx.user);
  const id = ctx.params.activityId as string;
  const existing = await prisma.agendaActivity.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Agenda activity');

  await prisma.agendaActivity.delete({ where: { id } });
  await logAudit(ctx.user!.id, 'agenda.activity.deleted', 'agendaActivity', id);
  return Response.json({ deleted: true });
};

export const agendaHandlers = {
  getAgenda: wrap(getAgenda, { auth: 'user', rate: 'api' }),
  createDay: wrap(createDay, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'agenda.day.created', entity: 'agendaDay' }
  }),
  updateDay: wrap(updateDay, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'agenda.day.updated', entity: 'agendaDay' }
  }),
  deleteDay: wrap(deleteDay, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'agenda.day.deleted', entity: 'agendaDay' }
  }),
  createActivity: wrap(createActivity, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'agenda.activity.created', entity: 'agendaActivity' }
  }),
  updateActivity: wrap(updateActivity, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'agenda.activity.updated', entity: 'agendaActivity' }
  }),
  deleteActivity: wrap(deleteActivity, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'agenda.activity.deleted', entity: 'agendaActivity' }
  })
};
