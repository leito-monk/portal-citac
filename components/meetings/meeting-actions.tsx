'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Play, Trash2, UserPlus, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/components/api-client';

interface MeetingActionsProps {
  meetingId: string;
  status: string;
  canManage: boolean;
  users: Array<{ id: string; name: string | null; email: string | null }>;
}

export function MeetingActions({ meetingId, status, canManage, users }: MeetingActionsProps) {
  const t = useTranslations('meetings');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [recordingUrl, setRecordingUrl] = React.useState('');
  const [newUserId, setNewUserId] = React.useState('');
  const [newUserRole, setNewUserRole] = React.useState<'host' | 'presenter' | 'attendee'>('attendee');

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setBusy(false);
    }
  }

  function handleJoin() {
    run(async () => {
      const res = await api<{ jitsiUrl: string; token: string; expiresInSeconds: number }>(
        `/api/v1/meetings/${meetingId}/join`,
        { method: 'POST' }
      );
      window.open(res.jitsiUrl, '_blank', 'noopener');
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleJoin} disabled={busy}>
          <Video className="h-4 w-4" aria-hidden />
          {t('join')}
        </Button>
        {canManage && status === 'scheduled' ? (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => run(() => api(`/api/v1/meetings/${meetingId}/start`, { method: 'POST' }))}
          >
            <Play className="h-4 w-4" aria-hidden />
            {t('status.live')}
          </Button>
        ) : null}
        {canManage ? (
          <Button
            variant="ghost"
            className="text-destructive"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(tCommon('confirmDelete'))) return;
              run(() => api(`/api/v1/meetings/${meetingId}`, { method: 'DELETE' }));
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            {tCommon('delete')}
          </Button>
        ) : null}
      </div>

      {canManage ? (
        <div className="space-y-3 rounded-lg border p-4">
          <h3 className="text-sm font-semibold">{t('recording')}</h3>
          <div className="flex flex-wrap gap-2">
            <Input
              value={recordingUrl}
              onChange={(e) => setRecordingUrl(e.target.value)}
              placeholder={t('recordingUrl')}
              className="max-w-md flex-1"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={busy || !recordingUrl}
              onClick={() =>
                run(() =>
                  api(`/api/v1/meetings/${meetingId}/recording`, {
                    method: 'POST',
                    body: { recordingUrl }
                  })
                )
              }
            >
              {t('saveRecording')}
            </Button>
          </div>

          <h3 className="pt-2 text-sm font-semibold">{t('addParticipant')}</h3>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="mp-user">{t('participants')}</Label>
              <select
                id="mp-user"
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                className="flex h-9 w-full min-w-48 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                <option value="">{t('participants')}</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email || '—'}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="mp-role">{t('role.attendee')}</Label>
              <select
                id="mp-role"
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as 'host' | 'presenter' | 'attendee')}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                <option value="host">{t('role.host')}</option>
                <option value="presenter">{t('role.presenter')}</option>
                <option value="attendee">{t('role.attendee')}</option>
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || !newUserId}
              onClick={() =>
                run(() =>
                  api(`/api/v1/meetings/${meetingId}/participants`, {
                    method: 'POST',
                    body: { userId: newUserId, role: newUserRole }
                  })
                )
              }
            >
              <UserPlus className="h-4 w-4" aria-hidden />
              {t('addParticipant')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
