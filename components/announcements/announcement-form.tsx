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

interface AnnouncementFormProps {
  missions?: Array<{ id: string; name: string; nameZh: string | null }>;
}

export function AnnouncementForm({ missions = [] }: AnnouncementFormProps) {
  const t = useTranslations('announcements');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [titleZh, setTitleZh] = React.useState('');
  const [content, setContent] = React.useState('');
  const [contentZh, setContentZh] = React.useState('');
  const [missionId, setMissionId] = React.useState('');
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
      await api('/api/v1/announcements', { method: 'POST', body });
      router.refresh();
      setOpen(false);
      setTitle('');
      setTitleZh('');
      setContent('');
      setContentZh('');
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
      <h2 className="text-sm font-semibold">{t('createTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="a-title">{t('titleLabel')} *</Label>
          <Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="a-title-zh">{t('titleZh')}</Label>
          <Input id="a-title-zh" value={titleZh} onChange={(e) => setTitleZh(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="a-content">{t('content')} *</Label>
        <Textarea id="a-content" rows={4} value={content} onChange={(e) => setContent(e.target.value)} required />
      </div>
      <div className="space-y-1">
        <Label htmlFor="a-content-zh">{t('contentZh')}</Label>
        <Textarea id="a-content-zh" rows={3} value={contentZh} onChange={(e) => setContentZh(e.target.value)} />
      </div>
      {missions.length > 0 ? (
        <div className="space-y-1">
          <Label htmlFor="a-mission">{t('mission')}</Label>
          <select
            id="a-mission"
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
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {tCommon('cancel')}
        </Button>
      </div>
    </form>
  );
}
