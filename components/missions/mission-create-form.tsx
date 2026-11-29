'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/components/api-client';

export interface MissionFormData {
  id: string;
  name: string;
  nameZh: string | null;
  description: string | null;
  descriptionZh: string | null;
  startDate: string;
  endDate: string;
  cities: string[];
}

interface MissionCreateFormProps {
  mission?: MissionFormData;
  onDone?: () => void;
}

export function MissionCreateForm({ mission, onDone }: MissionCreateFormProps) {
  const t = useTranslations('missions');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const isEdit = Boolean(mission);
  const fieldId = mission ? `m-${mission.id}` : 'm';

  const [name, setName] = React.useState(mission?.name ?? '');
  const [nameZh, setNameZh] = React.useState(mission?.nameZh ?? '');
  const [description, setDescription] = React.useState(mission?.description ?? '');
  const [descriptionZh, setDescriptionZh] = React.useState(mission?.descriptionZh ?? '');
  const [startDate, setStartDate] = React.useState(mission?.startDate ?? '');
  const [endDate, setEndDate] = React.useState(mission?.endDate ?? '');
  const [cities, setCities] = React.useState(mission?.cities.join(', ') ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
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
    };
    try {
      if (isEdit && mission) {
        await api(`/api/v1/missions/${mission.id}`, { method: 'PATCH', body });
        router.refresh();
        onDone?.();
      } else {
        await api('/api/v1/missions', { method: 'POST', body });
        router.refresh();
        window.location.href = '/missions';
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md space-y-3 rounded-lg border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">{isEdit ? t('editTitle') : t('createTitle')}</h2>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-name`}>{t('name')} *</Label>
        <Input
          id={`${fieldId}-name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={3}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-name-zh`}>{t('nameZh')}</Label>
        <Input
          id={`${fieldId}-name-zh`}
          value={nameZh}
          onChange={(e) => setNameZh(e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-desc`}>{t('description')}</Label>
        <Textarea
          id={`${fieldId}-desc`}
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-desc-zh`}>{t('descriptionZh')}</Label>
        <Textarea
          id={`${fieldId}-desc-zh`}
          rows={2}
          value={descriptionZh}
          onChange={(e) => setDescriptionZh(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor={`${fieldId}-start`}>{t('startDate')} *</Label>
          <Input
            id={`${fieldId}-start`}
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${fieldId}-end`}>{t('endDate')} *</Label>
          <Input
            id={`${fieldId}-end`}
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${fieldId}-cities`}>{t('cities')} *</Label>
        <Input
          id={`${fieldId}-cities`}
          placeholder="Shanghai, Beijing, Shenzhen"
          value={cities}
          onChange={(e) => setCities(e.target.value)}
          required
        />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? tCommon('loading') : tCommon('save')}
        </Button>
        {isEdit ? (
          <Button type="button" variant="ghost" onClick={onDone}>
            {tCommon('cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
