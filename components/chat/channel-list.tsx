'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Hash, Building2, Layers, MessageSquare, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { ChatChannel, ChatCompany, ChatMission, ChannelType } from './types';

const TYPE_ICONS: Record<ChannelType, React.ComponentType<{ className?: string }>> = {
  general: Hash,
  company: Building2,
  sector: Layers,
  dm: MessageSquare
};

interface ChannelListProps {
  missions: ChatMission[];
  companies: ChatCompany[];
  activeChannelId: string | null;
  isAdmin: boolean;
  onSelectChannel: (channel: ChatChannel, mission: ChatMission) => void;
  onCreateChannel: (data: {
    missionId: string;
    name: string;
    nameZh?: string;
    type: ChannelType;
    companyId?: string;
    sector?: string;
  }) => Promise<void>;
}

export function ChannelList({
  missions,
  companies,
  activeChannelId,
  isAdmin,
  onSelectChannel,
  onCreateChannel
}: ChannelListProps) {
  const t = useTranslations('chat');
  const locale = useLocale();
  const [showNew, setShowNew] = React.useState(false);
  const [form, setForm] = React.useState({
    missionId: '',
    name: '',
    nameZh: '',
    type: 'general' as ChannelType,
    companyId: '',
    sector: ''
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const channelLabel = (ch: ChatChannel) => {
    if (locale === 'zh-CN' && ch.nameZh) return ch.nameZh;
    return ch.name;
  };

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.missionId || !form.name.trim()) return;
    if (form.type === 'company' && !form.companyId) {
      setError(t('companyRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreateChannel({
        missionId: form.missionId,
        name: form.name.trim(),
        nameZh: form.nameZh.trim() || undefined,
        type: form.type,
        companyId: form.companyId.trim() || undefined,
        sector: form.sector.trim() || undefined
      });
      setForm({ missionId: '', name: '', nameZh: '', type: 'general', companyId: '', sector: '' });
      setShowNew(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="flex h-full w-full flex-col border-r bg-muted/20 md:w-72">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{t('title')}</h2>
        {isAdmin ? (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => setShowNew((v) => !v)}
          >
            {showNew ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {t('newChannel')}
          </Button>
        ) : null}
      </div>

      {isAdmin && showNew ? (
        <form onSubmit={handleCreate} className="space-y-3 border-b px-4 py-3">
          <div className="space-y-1">
            <Label htmlFor="new-channel-name" className="text-xs">{t('channelName')}</Label>
            <Input
              id="new-channel-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              minLength={2}
              maxLength={80}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('channelNameZh')}</Label>
            <Input
              value={form.nameZh}
              onChange={(e) => setForm((f) => ({ ...f, nameZh: e.target.value }))}
              maxLength={80}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t('channelType')}</Label>
            <Select
              value={form.type}
              onValueChange={(v) => setForm((f) => ({ ...f, type: v as ChannelType }))}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">{t('general')}</SelectItem>
                <SelectItem value="company">{t('company')}</SelectItem>
                <SelectItem value="sector">{t('sector')}</SelectItem>
                <SelectItem value="dm">{t('dm')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {form.type === 'sector' ? (
            <div className="space-y-1">
              <Label className="text-xs">{t('sector')}</Label>
              <Input
                value={form.sector}
                onChange={(e) => setForm((f) => ({ ...f, sector: e.target.value }))}
                maxLength={120}
              />
            </div>
          ) : null}
          {form.type === 'company' ? (
            <div className="space-y-1">
              <Label className="text-xs">{t('company')}</Label>
              <Select
                value={form.companyId || undefined}
                onValueChange={(v) => setForm((f) => ({ ...f, companyId: v }))}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder={t('company')} />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nameZh && locale === 'zh-CN'
                        ? c.nameZh
                        : c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="space-y-1">
            <Label htmlFor="new-channel-mission" className="text-xs">{t('mission')}</Label>
            <Select
              value={form.missionId}
              onValueChange={(v) => setForm((f) => ({ ...f, missionId: v }))}
            >
              <SelectTrigger id="new-channel-mission" className="h-8 text-xs">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {missions.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.nameZh && locale === 'zh-CN'
                      ? m.nameZh
                      : m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <Button type="submit" size="sm" className="w-full" disabled={busy}>
            {t('createChannel')}
          </Button>
        </form>
      ) : null}

      <div className="flex-1 overflow-y-auto">
        {missions.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">{t('noChannels')}</p>
        ) : (
          missions.map((mission) => (
            <div key={mission.id} className="py-2">
              <p className="px-4 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {mission.nameZh && locale === 'zh-CN'
                  ? mission.nameZh
                  : mission.name}
              </p>
              <ul className="space-y-0.5 px-2">
                {mission.channels.map((ch) => {
                  const Icon = TYPE_ICONS[ch.type] || Hash;
                  const active = ch.id === activeChannelId;
                  return (
                    <li key={ch.id}>
                      <button
                        type="button"
                        onClick={() => onSelectChannel(ch, mission)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                          active
                            ? 'bg-primary text-primary-foreground'
                            : 'text-foreground hover:bg-accent/10'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="truncate">{channelLabel(ch)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
