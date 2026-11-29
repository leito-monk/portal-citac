'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { api } from '@/components/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function WebhookForm() {
  const t = useTranslations('admin');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [url, setUrl] = React.useState('');
  const [events, setEvents] = React.useState('');
  const [secret, setSecret] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [createdSecret, setCreatedSecret] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const eventList = events
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api<{ webhook: { secret?: string } }>('/api/v1/webhooks', {
        method: 'POST',
        body: {
          url,
          events: eventList,
          ...(secret ? { secret } : {})
        }
      });
      setCreatedSecret(res.webhook.secret || null);
      setUrl('');
      setEvents('');
      setSecret('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden /> {t('addWebhook')}
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t('addWebhook')}</h3>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} aria-label={t('addWebhook')}>
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="wh-url">{t('webhookUrl')}</Label>
        <Input
          id="wh-url"
          type="url"
          required
          placeholder="https://example.com/webhook"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="wh-events">{t('webhookEvents')}</Label>
        <Input
          id="wh-events"
          required
          placeholder="mission.published, meeting.started"
          value={events}
          onChange={(e) => setEvents(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="wh-secret">{t('webhookSecret')}</Label>
        <Input
          id="wh-secret"
          type="text"
          placeholder="—"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
        />
      </div>

      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {createdSecret ? (
        <p className="rounded bg-green-50 p-2 text-xs text-green-700">
          Secret: <code className="break-all font-mono">{createdSecret}</code>
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={saving}>
        {saving ? '…' : t('addWebhook')}
      </Button>
    </form>
  );
}
