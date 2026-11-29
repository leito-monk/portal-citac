'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

interface MeetingFormProps {
  missions?: Array<{ id: string; name: string; nameZh: string | null }>;
}

export function MeetingForm({ missions = [] }: MeetingFormProps) {
  const t = useTranslations('meetings');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [titleZh, setTitleZh] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [descriptionZh, setDescriptionZh] = React.useState('');
  const [start, setStart] = React.useState('');
  const [end, setEnd] = React.useState('');
  const [missionId, setMissionId] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api('/api/v1/meetings', {
        method: 'POST',
        body: {
          title,
          titleZh: titleZh || null,
          description: description || null,
          descriptionZh: descriptionZh || null,
          scheduledStart: new Date(start).toISOString(),
          scheduledEnd: new Date(end).toISOString(),
          missionId: missionId || null
        }
      });
      router.refresh();
      setOpen(false);
      setTitle('');
      setTitleZh('');
      setDescription('');
      setDescriptionZh('');
      setStart('');
      setEnd('');
      setMissionId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <CalendarPlus className="h-4 w-4" aria-hidden />
        {t('new')}
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl space-y-3 rounded-lg border bg-card p-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{t('new')}</h2>
        <Button type="button" variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label={tCommon('cancel')}>
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="m-title">{t('titleLabel')} *</Label>
          <Input id="m-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="m-title-zh">{t('titleZh')}</Label>
          <Input id="m-title-zh" value={titleZh} onChange={(e) => setTitleZh(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="m-start">{t('start')} *</Label>
          <Input
            id="m-start"
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="m-end">{t('end')} *</Label>
          <Input
            id="m-end"
            type="datetime-local"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="m-desc">{t('description')}</Label>
        <Textarea id="m-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="m-desc-zh">{t('descriptionZh')}</Label>
        <Textarea id="m-desc-zh" rows={2} value={descriptionZh} onChange={(e) => setDescriptionZh(e.target.value)} />
      </div>
      {missions.length > 0 ? (
        <div className="space-y-1">
          <Label htmlFor="m-mission">{t('mission')}</Label>
          <select
            id="m-mission"
            value={missionId}
            onChange={(e) => setMissionId(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
          >
            <option value="">{t('mission')}</option>
            {missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nameZh || m.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? tCommon('loading') : tCommon('save')}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {tCommon('cancel')}
        </Button>
      </div>
    </form>
  );
}
