'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Handshake } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { api } from '@/components/api-client';

interface InteractionFormProps {
  interaction?: {
    id: string;
    companyId: string;
    type: string;
    date: string;
    summary: string;
    summaryZh: string | null;
    followUpNeeded: boolean;
    followUpDate: string | null;
    notes: string | null;
    missionId: string | null;
  };
  companies?: Array<{ id: string; name: string; nameZh: string | null }>;
  onDone?: () => void;
}

const TYPES = ['reunion', 'email', 'telefono', 'whatsapp', 'feria', 'otro'] as const;

export function InteractionForm({ interaction, companies, onDone }: InteractionFormProps) {
  const t = useTranslations('contacts');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const isEdit = Boolean(interaction);

  const [open, setOpen] = React.useState(false);
  const [companyId, setCompanyId] = React.useState(interaction?.companyId ?? '');
  const [type, setType] = React.useState<string>(interaction?.type ?? 'reunion');
  const [date, setDate] = React.useState(
    interaction ? interaction.date.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [summary, setSummary] = React.useState(interaction?.summary ?? '');
  const [summaryZh, setSummaryZh] = React.useState(interaction?.summaryZh ?? '');
  const [followUpNeeded, setFollowUpNeeded] = React.useState(interaction?.followUpNeeded ?? false);
  const [followUpDate, setFollowUpDate] = React.useState(
    interaction?.followUpDate ? interaction.followUpDate.slice(0, 10) : ''
  );
  const [notes, setNotes] = React.useState(interaction?.notes ?? '');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      companyId,
      type,
      date,
      summary,
      summaryZh: summaryZh || null,
      followUpNeeded,
      followUpDate: followUpNeeded && followUpDate ? followUpDate : null,
      notes: notes || null
    };
    try {
      if (isEdit && interaction) {
        await api(`/api/v1/contacts/${interaction.id}`, { method: 'PATCH', body });
      } else {
        await api('/api/v1/contacts', { method: 'POST', body });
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
        <Handshake className="h-4 w-4" aria-hidden />
        {t('new')}
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-lg space-y-3 rounded-lg border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">{isEdit ? t('edit') : t('new')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="i-company">{t('company')} *</Label>
          {companies && companies.length > 0 ? (
            <select
              id="i-company"
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              required
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            >
              <option value="" disabled>
                {t('selectCompany')}
              </option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameZh || c.name}
                </option>
              ))}
            </select>
          ) : (
            <Input
              id="i-company"
              placeholder={t('companyIdPlaceholder')}
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              required
            />
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="i-type">{t('type.label')} *</Label>
          <select
            id="i-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
          >
            {TYPES.map((ty) => (
              <option key={ty} value={ty}>
                {t(`type.${ty}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="i-date">{t('date')}</Label>
        <Input id="i-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="i-summary">{t('summary')} *</Label>
        <Textarea
          id="i-summary"
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          required
          minLength={3}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="i-summary-zh">{t('summaryZh')}</Label>
        <Textarea
          id="i-summary-zh"
          rows={2}
          value={summaryZh}
          onChange={(e) => setSummaryZh(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="i-followup"
          checked={followUpNeeded}
          onCheckedChange={(v) => setFollowUpNeeded(v === true)}
        />
        <Label htmlFor="i-followup">{t('followUp')}</Label>
      </div>
      {followUpNeeded ? (
        <div className="space-y-1">
          <Label htmlFor="i-followup-date">{t('followUpDate')}</Label>
          <Input
            id="i-followup-date"
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
          />
        </div>
      ) : null}
      <div className="space-y-1">
        <Label htmlFor="i-notes">{t('notes')}</Label>
        <Textarea id="i-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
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
