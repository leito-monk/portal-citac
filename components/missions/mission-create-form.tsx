'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

export function MissionCreateForm() {
  const t = useTranslations('missions');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [name, setName] = React.useState('');
  const [nameZh, setNameZh] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [descriptionZh, setDescriptionZh] = React.useState('');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  const [cities, setCities] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api('/api/v1/missions', {
        method: 'POST',
        body: {
          name,
          nameZh: nameZh || null,
          description: description || null,
          descriptionZh: descriptionZh || null,
          startDate,
          endDate,
          cities: cities
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean)
        }
      });
      router.refresh();
      window.location.href = '/missions';
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-3 rounded-lg border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">{t('createTitle')}</h2>
      <div className="space-y-1">
        <Label htmlFor="m-name">{t('name')} *</Label>
        <Input id="m-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={3} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="m-name-zh">{t('nameZh')}</Label>
        <Input id="m-name-zh" value={nameZh} onChange={(e) => setNameZh(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="m-desc">{t('description')}</Label>
        <Textarea id="m-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="m-desc-zh">{t('descriptionZh')}</Label>
        <Textarea id="m-desc-zh" rows={2} value={descriptionZh} onChange={(e) => setDescriptionZh(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="m-start">{t('startDate')} *</Label>
          <Input id="m-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="m-end">{t('endDate')} *</Label>
          <Input id="m-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="m-cities">{t('cities')} *</Label>
        <Input
          id="m-cities"
          placeholder="Shanghai, Beijing, Shenzhen"
          value={cities}
          onChange={(e) => setCities(e.target.value)}
          required
        />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" disabled={saving} className="w-full">
        {saving ? tCommon('loading') : tCommon('create')}
      </Button>
    </form>
  );
}
