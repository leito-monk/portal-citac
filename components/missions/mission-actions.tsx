'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/components/api-client';
import { MissionCreateForm, type MissionFormData } from '@/components/missions/mission-create-form';

interface MissionActionsProps {
  missionId: string;
  role: string;
  myStatus?: 'confirmed' | 'pending' | 'cancelled' | null;
  mission?: MissionFormData;
}

export function MissionActions({ missionId, role, myStatus, mission }: MissionActionsProps) {
  const t = useTranslations('missions');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = React.useState('');
  const [inviteSent, setInviteSent] = React.useState(false);
  const [editing, setEditing] = React.useState(false);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setBusy(false);
    }
  }

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-3">
      {myStatus === 'pending' ? (
        <Button
          variant="accent"
          disabled={busy}
          onClick={() => run(() => api(`/api/v1/missions/${missionId}/confirm`, { method: 'POST' }))}
        >
          {t('confirmInvite')}
        </Button>
      ) : null}

      {isAdmin ? (
        <div className="space-y-3 rounded-lg border p-4">
          {mission ? (
            <div className="border-b pb-3">
              {editing ? (
                <MissionCreateForm mission={mission} onDone={() => setEditing(false)} />
              ) : (
                <Button variant="outline" disabled={busy} onClick={() => setEditing(true)}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                  {t('editTitle')}
                </Button>
              )}
            </div>
          ) : null}

          <h3 className="text-sm font-semibold">{t('invite')}</h3>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex-1 space-y-1">
              <Label htmlFor="invite-email" className="sr-only">{t('inviteEmail')}</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder={t('inviteEmail')}
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              disabled={busy || !inviteEmail}
              onClick={() =>
                run(async () => {
                  await api(`/api/v1/missions/${missionId}/invite`, {
                    method: 'POST',
                    body: { email: inviteEmail }
                  });
                  setInviteEmail('');
                  setInviteSent(true);
                  setTimeout(() => setInviteSent(false), 3000);
                })
              }
            >
              {t('invite')}
            </Button>
          </div>
          {inviteSent ? <p className="text-sm text-muted-foreground">{t('inviteSent')}</p> : null}

          <div className="border-t pt-3">
            <Button
              disabled={busy}
              onClick={() => run(() => api(`/api/v1/missions/${missionId}/publish`, { method: 'POST' }))}
            >
              {t('publish')}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">{t('publishHint')}</p>
          </div>
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}
