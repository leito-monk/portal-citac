'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Paperclip, Pencil, Trash2, Check, CheckCheck, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import type { ChatMessage } from './types';

const REACTION_EMOJIS = ['👍', '✅', '🇦🇷', '🇨🇳'];

interface MessageListProps {
  messages: ChatMessage[];
  currentUserId: string;
  isAdmin: boolean;
  replyTo: ChatMessage | null;
  typingUsers: string[];
  onReact: (message: ChatMessage, emoji: string) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onReply: (message: ChatMessage) => void;
  onCancelReply: () => void;
}

function formatTime(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function dayLabel(iso: string, locale: string, t: (k: string) => string): string {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (day.getTime() === today.getTime()) return t('today');
  if (day.getTime() === yesterday.getTime()) return t('yesterday');
  try {
    return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(d);
  } catch {
    return d.toDateString();
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MessageList({
  messages,
  currentUserId,
  isAdmin,
  replyTo,
  typingUsers,
  onReact,
  onEdit,
  onDelete,
  onReply,
  onCancelReply
}: MessageListProps) {
  const t = useTranslations('chat');
  const locale = useLocale();
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typingUsers.length]);

  // Agrupa mensajes por día.
  const groups: Array<{ label: string; items: ChatMessage[] }> = [];
  for (const m of messages) {
    const label = dayLabel(m.createdAt, locale, t);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(m);
    else groups.push({ label, items: [m] });
  }

  const typingNames = typingUsers
    .map((id) => messages.find((m) => m.userId === id)?.user?.name || id)
    .filter(Boolean);

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">—</p>
        ) : (
          groups.map((g) => (
            <div key={g.label} className="mb-4">
              <div className="mb-2 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">{g.label}</span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <ul className="space-y-3">
                {g.items.map((m) => {
                  const own = m.userId === currentUserId;
                  const canModify = own || isAdmin;
                  const reactions = (m.reactions || {}) as Record<string, string[]>;
                  const reactionEntries = Object.entries(reactions).filter(
                    ([, users]) => users.length > 0
                  );
                  return (
                    <li key={m.id} className="group flex gap-3">
                      <Avatar className="h-8 w-8">
                        {m.user?.avatarUrl ? (
                          <AvatarImage src={m.user.avatarUrl} alt="" />
                        ) : null}
                        <AvatarFallback className="bg-citac-blue text-xs text-white">
                          {(m.user?.name || m.user?.email || '?').slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold">
                            {m.user?.name || m.user?.email || '—'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatTime(m.createdAt, locale)}
                          </span>
                          {m.editedAt ? (
                            <span className="text-xs text-muted-foreground">
                              ({t('edited')})
                            </span>
                          ) : null}
                          {own ? (
                            <span className="flex items-center gap-0.5 text-xs text-muted-foreground" title={t('sent')}>
                              <Check className="h-3 w-3" aria-hidden />
                            </span>
                          ) : null}
                        </div>
                        <p className="whitespace-pre-line break-words text-sm">{m.body}</p>
                        {m.attachments && m.attachments.length > 0 ? (
                          <ul className="mt-1.5 flex flex-wrap gap-2">
                            {m.attachments.map((a, i) => (
                              <li key={i}>
                                <a
                                  href={a.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1.5 text-xs hover:bg-accent/10"
                                >
                                  <Paperclip className="h-3.5 w-3.5" aria-hidden />
                                  <span className="max-w-[16rem] truncate">{a.name}</span>
                                  <span className="text-muted-foreground">{formatSize(a.size)}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {reactionEntries.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {reactionEntries.map(([emoji, users]) => {
                              const mine = users.includes(currentUserId);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => onReact(m, emoji)}
                                  aria-pressed={mine}
                                  className={cn(
                                    'flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors',
                                    mine
                                      ? 'border-accent bg-accent/10'
                                      : 'bg-muted/40 hover:bg-accent/10'
                                  )}
                                >
                                  <span aria-hidden>{emoji}</span>
                                  <span>{users.length}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                      {canModify ? (
                        <div className="flex flex-col items-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                          <button
                            type="button"
                            title={t('reply')}
                            aria-label={t('reply')}
                            onClick={() => onReply(m)}
                            className="rounded p-1 text-muted-foreground hover:bg-accent/10 hover:text-foreground"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            title={t('editMessage')}
                            aria-label={t('editMessage')}
                            onClick={() => onEdit(m)}
                            className="rounded p-1 text-muted-foreground hover:bg-accent/10 hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            title={t('deleteMessage')}
                            aria-label={t('deleteMessage')}
                            onClick={() => onDelete(m)}
                            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {typingNames.length > 0 ? (
        <p className="px-4 pb-1 text-xs text-muted-foreground" aria-live="polite">
          {typingNames.map((n) => t('typing', { name: n })).join('  ')}
        </p>
      ) : null}
    </div>
  );
}
