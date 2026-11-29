'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

export interface AnnouncementFormData {
  id: string;
  title: string;
  titleZh: string | null;
  content: string;
  contentZh: string | null;
  missionId: string | null;
}

interface AnnouncementFormProps {
  missions?: Array<{ id: string; name: string; nameZh: string | null }>;
  announcement?: AnnouncementFormData;
  onDone?: () => void;
}

export function AnnouncementForm({ missions = [], announcement, onDone }: AnnouncementFormProps) {
  const t = useTranslations('announcements');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const isEdit = Boolean(announcement);
  const fieldId = announcement ? `a-${announcement.id}` : 'a';

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState(announcement?.title ?? '');
  const [titleZh, setTitleZh] = React.useState(announcement?.titleZh ?? '');
  const [content, setContent] = React.useState(announcement?.content ?? '');
  const [contentZh, setContentZh] = React.useState(announcement?.contentZh ?? '');
  const [missionId, setMissionId] = React.useState(announcement?.missionId ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      title,
      titleZh: titleZh || null,
      content,
      contentZh: contentZh || null,
      missionId: missionId || null
    };
    try {
      if (isEdit && announcement) {
        await api(`/api/v1/announcements/${announcement.id}`, { method: 'PATCH', body });
      } else {
        await api('/api/v1/announcements', { method: 'POST', body });
      }
      router.refresh();
      setOpen(false);
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setSaving(false);
    }
  }

  if (!open && !isEdit) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Megaphone className="h-4 w-4" aria-hidden />
        {t('createTitle')}
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl space-y-3 rounded-lg border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">{isEdit ? t('editTitle') : t('createTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={`${fieldId}-title`}>{t('titleLabel')} *</Label>
          <Input
            id={`${fieldId}-title`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${fieldId}-title-zh`}>{t('titleZh')}</Label>
          <Input
            id={`${fieldId}-title-zh`}
            value={titleZh}
            onChange={(e) => setTitleZh(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-content`}>{t('content')} *</Label>
        <Textarea
          id={`${fieldId}-content`}
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-content-zh`}>{t('contentZh')}</Label>
        <Textarea
          id={`${fieldId}-content-zh`}
          rows={3}
          value={contentZh}
          onChange={(e) => setContentZh(e.target.value)}
        />
      </div>
      {missions.length > 0 ? (
        <div className="space-y-1">
          <Label htmlFor={`${fieldId}-mission`}>{t('mission')}</Label>
          <select
            id={`${fieldId}-mission`}
            value={missionId}
            onChange={(e) => setMissionId(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
          >
            <option value="">{t('noMission')}</option>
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
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setOpen(false);
            onDone?.();
          }}
        >
          {tCommon('cancel')}
        </Button>
      </div>
    </form>
  );
}
