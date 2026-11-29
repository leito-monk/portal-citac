'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Paperclip, Send, X, Pencil } from 'lucide-react';
import { api } from '@/components/api-client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { ChatAttachment, ChatMessage } from './types';

const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.docx', '.xlsx']);

interface ComposerProps {
  channelId: string;
  replyTo: ChatMessage | null;
  editing: ChatMessage | null;
  onSend: (body: string, attachments: ChatAttachment[], replyTo: string | null) => void;
  onEditSave: (messageId: string, body: string) => void;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
}

export function Composer({
  channelId,
  replyTo,
  editing,
  onSend,
  onEditSave,
  onCancelReply,
  onCancelEdit,
  onTypingStart,
  onTypingStop
}: ComposerProps) {
  const t = useTranslations('chat');
  const [body, setBody] = React.useState('');
  const [attachments, setAttachments] = React.useState<ChatAttachment[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const typingTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSent = React.useRef(false);

  // Al cambiar de canal o entrar/salir de edición, resetea el estado.
  React.useEffect(() => {
    setBody('');
    setAttachments([]);
    setError(null);
    typingSent.current = false;
  }, [channelId, editing?.id]);

  // Al entrar en edición, carga el texto del mensaje.
  React.useEffect(() => {
    if (editing) setBody(editing.body);
  }, [editing]);

  function emitTypingStart() {
    if (!typingSent.current) {
      typingSent.current = true;
      onTypingStart();
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      typingSent.current = false;
      onTypingStop();
    }, 3000);
  }

  function handleInput(value: string) {
    setBody(value);
    if (value.trim()) emitTypingStart();
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);

    if (file.size > MAX_BYTES) {
      setError(t('fileTooBig'));
      return;
    }
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      setError(t('invalidFileType'));
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api<{ url: string; name: string; size: number }>(
        `/api/v1/channels/${channelId}/attachments`,
        { method: 'POST', formData: fd }
      );
      setAttachments((a) => [...a, { url: res.url, name: res.name, size: res.size }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    } finally {
      setUploading(false);
    }
  }

  function handleSend() {
    const text = body.trim();
    if (!text && attachments.length === 0) return;
    onSend(text, attachments, replyTo?.id ?? null);
    setBody('');
    setAttachments([]);
    setError(null);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingSent.current = false;
    onTypingStop();
  }

  function handleEditSave() {
    if (!editing) return;
    const text = body.trim();
    if (!text) return;
    onEditSave(editing.id, text);
    setBody('');
    setError(null);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (editing) handleEditSave();
      else handleSend();
    }
    if (e.key === 'Escape') {
      if (editing) onCancelEdit();
      else if (replyTo) onCancelReply();
    }
  }

  return (
    <div className="border-t px-4 py-3">
      {replyTo ? (
        <div className="mb-2 flex items-center justify-between rounded-md border-l-4 border-accent bg-muted/40 px-3 py-2 text-xs">
          <span className="truncate">
            {t('replyingTo', { name: replyTo.user?.name || replyTo.user?.email || '—' })}
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            className="ml-2 shrink-0 text-muted-foreground hover:text-foreground"
            aria-label={t('cancelReply')}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ) : null}

      {editing ? (
        <div className="mb-2 flex items-center justify-between rounded-md border-l-4 border-citac-blue bg-muted/40 px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5">
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            {t('editMessage')}
          </span>
          <button
            type="button"
            onClick={onCancelEdit}
            className="ml-2 shrink-0 text-muted-foreground hover:text-foreground"
            aria-label={t('cancelReply')}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ) : null}

      {attachments.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-2">
          {attachments.map((a, i) => (
            <li key={i} className="flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs">
              <Paperclip className="h-3.5 w-3.5" aria-hidden />
              <span className="max-w-[12rem] truncate">{a.name}</span>
              <button
                type="button"
                onClick={() => setAttachments((arr) => arr.filter((_, j) => j !== i))}
                aria-label="remove"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? <p className="mb-2 text-xs text-destructive">{error}</p> : null}

      <div className="flex items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
          onChange={handleFile}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          aria-label={t('attachFile')}
          title={t('attachFile')}
        >
          <Paperclip className="h-4 w-4" aria-hidden />
        </Button>
        <Textarea
          value={body}
          onChange={(e) => handleInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={editing ? t('editMessage') : t('typeMessage')}
          className="min-h-[38px] max-h-40 flex-1 resize-none"
          rows={1}
          aria-label={t('typeMessage')}
        />
        {editing ? (
          <Button type="button" size="sm" onClick={handleEditSave} disabled={!body.trim()}>
            {t('send')}
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="accent"
            onClick={handleSend}
            disabled={(!body.trim() && attachments.length === 0) || uploading}
            aria-label={t('send')}
          >
            <Send className="h-4 w-4" aria-hidden />
          </Button>
        )}
      </div>
    </div>
  );
}
