'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { io, type Socket } from 'socket.io-client';
import { cn } from '@/lib/utils';
import { api } from '@/components/api-client';
import { Button } from '@/components/ui/button';
import { ChannelList } from './channel-list';
import { MessageList } from './message-list';
import { Composer } from './composer';
import type { ChatAttachment, ChatChannel, ChatCompany, ChatMessage, ChatMission, ChatAppUser, ChannelType } from './types';

interface ChatRoomProps {
  missions: ChatMission[];
  companies: ChatCompany[];
  user: ChatAppUser;
  socketUrl: string;
}

interface TypingEntry {
  name: string;
  timer: ReturnType<typeof setTimeout>;
}

export function ChatRoom({ missions: initialMissions, companies, user, socketUrl }: ChatRoomProps) {
  const t = useTranslations('chat');
  const locale = useLocale();
  const [missions, setMissions] = React.useState<ChatMission[]>(initialMissions);
  const [activeChannel, setActiveChannel] = React.useState<ChatChannel | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
  const [editing, setEditing] = React.useState<ChatMessage | null>(null);
  const [typing, setTyping] = React.useState<Record<string, TypingEntry>>({});
  const [connected, setConnected] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const socketRef = React.useRef<Socket | null>(null);
  const activeChannelRef = React.useRef<ChatChannel | null>(null);
  activeChannelRef.current = activeChannel;

  const isAdmin = user.role === 'admin';

  // ── Socket connection ──────────────────────────────────────────────
  React.useEffect(() => {
    let socket: Socket | null = null;
    let cancelled = false;

    async function connect() {
      try {
        const res = await api<{ accessToken: string }>('/api/v1/auth/token', {
          method: 'POST'
        });
        if (cancelled) return;
        socket = io(socketUrl, {
          auth: { token: res.accessToken },
          transports: ['websocket', 'polling'],
          reconnectionAttempts: 5,
          timeout: 5000
        });
        socketRef.current = socket;

        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));
        socket.on('connect_error', () => setConnected(false));

        socket.on('message:new', (data: {
          id: string;
          channelId: string;
          userId: string;
          userName: string | null;
          body: string;
          replyTo: string | null;
          attachments: ChatAttachment[] | null;
          createdAt: string;
        }) => {
          const ch = activeChannelRef.current;
          if (!ch || data.channelId !== ch.id) return;
          const msg: ChatMessage = {
            id: data.id,
            channelId: data.channelId,
            userId: data.userId,
            body: data.body,
            replyTo: data.replyTo,
            attachments: data.attachments,
            reactions: null,
            editedAt: null,
            deleted: false,
            createdAt: data.createdAt,
            user: { id: data.userId, name: data.userName, email: '', avatarUrl: null }
          };
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          // Read receipt.
          socket?.emit('read:ack', { channelId: ch.id, messageId: data.id }, () => {});
        });

        socket.on('message:edited', (data: { id: string; channelId: string; body: string; editedAt: string }) => {
          const ch = activeChannelRef.current;
          if (!ch || data.channelId !== ch.id) return;
          setMessages((prev) =>
            prev.map((m) => (m.id === data.id ? { ...m, body: data.body, editedAt: data.editedAt } : m))
          );
        });

        socket.on('message:deleted', (data: { id: string; channelId: string }) => {
          const ch = activeChannelRef.current;
          if (!ch || data.channelId !== ch.id) return;
          setMessages((prev) => prev.filter((m) => m.id !== data.id));
        });

        socket.on('reaction:update', (data: { id: string; channelId: string; reactions: Record<string, string[]> | null }) => {
          const ch = activeChannelRef.current;
          if (!ch || data.channelId !== ch.id) return;
          setMessages((prev) =>
            prev.map((m) => (m.id === data.id ? { ...m, reactions: data.reactions } : m))
          );
        });

        socket.on('typing', (data: { channelId: string; userId: string; userName: string | null; typing: boolean }) => {
          const ch = activeChannelRef.current;
          if (!ch || data.channelId !== ch.id || data.userId === user.id) return;
          setTyping((prev) => {
            const next = { ...prev };
            if (data.typing) {
              if (next[data.userId]) clearTimeout(next[data.userId].timer);
              const timer = setTimeout(() => {
                setTyping((cur) => {
                  const c = { ...cur };
                  delete c[data.userId];
                  return c;
                });
              }, 3000);
              next[data.userId] = { name: data.userName || '', timer };
            } else {
              if (next[data.userId]) clearTimeout(next[data.userId].timer);
              delete next[data.userId];
            }
            return next;
          });
        });
      } catch {
        // Socket no disponible: seguimos en modo REST.
        setConnected(false);
      }
    }

    void connect();

    return () => {
      cancelled = true;
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
      socketRef.current = null;
    };
  }, [socketUrl, user.id]);

  // Limpia timers de typing al desmontar.
  React.useEffect(() => {
    return () => {
      Object.values(typing).forEach((e) => clearTimeout(e.timer));
    };
  }, [typing]);

  // ── Channel selection ──────────────────────────────────────────────
  async function selectChannel(channel: ChatChannel) {
    setActiveChannel(channel);
    setReplyTo(null);
    setEditing(null);
    setError(null);
    setLoading(true);
    try {
      const socket = socketRef.current;
      if (socket?.connected) {
        socket.emit('channel:join', { channelId: channel.id }, () => {});
      }
      const res = await api<{ data: ChatMessage[] }>(
        `/api/v1/channels/${channel.id}/messages`,
        { query: { limit: 100 } }
      );
      setMessages(res.data || []);
      const last = res.data?.[res.data.length - 1];
      if (last) {
        if (socket?.connected) {
          socket.emit('read:ack', { channelId: channel.id, messageId: last.id }, () => {});
        } else {
          await api(`/api/v1/channels/${channel.id}/read`, {
            method: 'POST',
            body: { messageId: last.id }
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    } finally {
      setLoading(false);
    }
  }

  // ── Send ───────────────────────────────────────────────────────────
  async function handleSend(body: string, attachments: ChatAttachment[], replyToId: string | null) {
    const ch = activeChannel;
    if (!ch) return;
    setError(null);
    try {
      const socket = socketRef.current;
      if (socket?.connected) {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            'message:send',
            { channelId: ch.id, body, replyTo: replyToId, attachments: attachments.length ? attachments : undefined },
            (ack: { ok: boolean; message?: ChatMessage; error?: string }) => {
              if (ack?.ok && ack.message) {
                const msg: ChatMessage = {
                  ...ack.message,
                  attachments: ack.message.attachments ?? attachments,
                  reactions: ack.message.reactions ?? null,
                  editedAt: ack.message.editedAt ?? null,
                  deleted: false,
                  user: { id: user.id, name: user.name, email: '', avatarUrl: null }
                };
                setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
                resolve();
              } else {
                reject(new Error(ack?.error || 'send failed'));
              }
            }
          );
        });
      } else {
        const res = await api<{ message: ChatMessage }>(`/api/v1/channels/${ch.id}/messages`, {
          method: 'POST',
          body: { body, replyTo: replyToId, attachments: attachments.length ? attachments : undefined }
        });
        setMessages((prev) => [...prev, { ...res.message, user: { id: user.id, name: user.name, email: '', avatarUrl: null } }]);
      }
      setReplyTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    }
  }

  // ── Edit ───────────────────────────────────────────────────────────
  async function handleEditSave(messageId: string, body: string) {
    const ch = activeChannel;
    if (!ch) return;
    setError(null);
    try {
      const socket = socketRef.current;
      if (socket?.connected) {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            'message:edit',
            { messageId, body },
            (ack: { ok: boolean; message?: ChatMessage; error?: string }) => {
              if (ack?.ok && ack.message) {
                setMessages((prev) =>
                  prev.map((m) => (m.id === messageId ? { ...m, body: ack.message!.body, editedAt: ack.message!.editedAt } : m))
                );
                resolve();
              } else {
                reject(new Error(ack?.error || 'edit failed'));
              }
            }
          );
        });
      } else {
        const res = await api<{ message: ChatMessage }>(`/api/v1/messages/${messageId}`, {
          method: 'PATCH',
          body: { body }
        });
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, body: res.message.body, editedAt: res.message.editedAt } : m))
        );
      }
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────
  async function handleDelete(message: ChatMessage) {
    const ch = activeChannel;
    if (!ch) return;
    setError(null);
    try {
      const socket = socketRef.current;
      if (socket?.connected) {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            'message:delete',
            { messageId: message.id },
            (ack: { ok: boolean; error?: string }) => {
              if (ack?.ok) {
                setMessages((prev) => prev.filter((m) => m.id !== message.id));
                resolve();
              } else {
                reject(new Error(ack?.error || 'delete failed'));
              }
            }
          );
        });
      } else {
        await api(`/api/v1/messages/${message.id}`, { method: 'DELETE' });
        setMessages((prev) => prev.filter((m) => m.id !== message.id));
      }
      if (editing?.id === message.id) setEditing(null);
      if (replyTo?.id === message.id) setReplyTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    }
  }

  // ── Reactions ──────────────────────────────────────────────────────
  async function handleReact(message: ChatMessage, emoji: string) {
    const ch = activeChannel;
    if (!ch) return;
    const reactions = (message.reactions || {}) as Record<string, string[]>;
    const users = reactions[emoji] || [];
    const mine = users.includes(user.id);
    const action = mine ? 'remove' : 'add';
    setError(null);
    try {
      const socket = socketRef.current;
      if (socket?.connected) {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            `reaction:${action}`,
            { messageId: message.id, emoji },
            (ack: { ok: boolean; message?: ChatMessage; error?: string }) => {
              if (ack?.ok && ack.message) {
                setMessages((prev) =>
                  prev.map((m) => (m.id === message.id ? { ...m, reactions: ack.message!.reactions } : m))
                );
                resolve();
              } else {
                reject(new Error(ack?.error || 'reaction failed'));
              }
            }
          );
        });
      } else {
        const res = await api<{ message: ChatMessage }>(`/api/v1/messages/${message.id}/reactions`, {
          method: 'POST',
          body: { emoji, action }
        });
        setMessages((prev) =>
          prev.map((m) => (m.id === message.id ? { ...m, reactions: res.message.reactions } : m))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'error');
    }
  }

  // ── Typing ─────────────────────────────────────────────────────────
  function emitTypingStart() {
    const ch = activeChannelRef.current;
    if (!ch) return;
    socketRef.current?.emit('typing:start', { channelId: ch.id });
  }

  function emitTypingStop() {
    const ch = activeChannelRef.current;
    if (!ch) return;
    socketRef.current?.emit('typing:stop', { channelId: ch.id });
  }

  // ── Channel creation (admin) ───────────────────────────────────────
  async function handleCreateChannel(data: {
    missionId: string;
    name: string;
    nameZh?: string;
    type: ChannelType;
    companyId?: string;
    sector?: string;
  }) {
    const res = await api<{ channel: ChatChannel }>(
      `/api/v1/missions/${data.missionId}/channels`,
      { method: 'POST', body: data }
    );
    setMissions((prev) =>
      prev.map((m) =>
        m.id === data.missionId
          ? { ...m, channels: [...m.channels, res.channel] }
          : m
      )
    );
  }

  const typingNames = Object.values(typing).map((e) => e.name).filter(Boolean);
  const channelOptions = missions.flatMap((mission) =>
    mission.channels.map((channel) => ({
      channel,
      label: `${locale === 'zh-CN' && mission.nameZh ? mission.nameZh : mission.name} / ${
        locale === 'zh-CN' && channel.nameZh ? channel.nameZh : channel.name
      }`
    }))
  );

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[480px] w-full overflow-hidden rounded-lg border bg-background">
      <div className="hidden w-0 flex-1 md:flex md:w-72 md:flex-none">
        <ChannelList
          missions={missions}
          companies={companies}
          activeChannelId={activeChannel?.id ?? null}
          isAdmin={isAdmin}
          onSelectChannel={(ch) => void selectChannel(ch)}
          onCreateChannel={(d) => handleCreateChannel(d)}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b p-2 md:hidden">
          <select
            aria-label={t('selectChannel')}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            value={activeChannel?.id ?? ''}
            onChange={(e) => {
              const option = channelOptions.find((o) => o.channel.id === e.target.value);
              if (option) void selectChannel(option.channel);
            }}
          >
            <option value="">{t('selectChannel')}</option>
            {channelOptions.map((option) => (
              <option key={option.channel.id} value={option.channel.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {activeChannel ? (
          <>
            <div className="flex items-center justify-between border-b px-4 py-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold">
                  {activeChannel.nameZh && locale === 'zh-CN'
                    ? activeChannel.nameZh
                    : activeChannel.name}
                </h2>
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    connected ? 'bg-green-500' : 'bg-amber-500'
                  )}
                  title={connected ? t('online') : 'offline'}
                  aria-hidden
                />
              </div>
              <span className="text-xs text-muted-foreground">
                {t('members')}
              </span>
            </div>

            {error ? (
              <p className="border-b bg-destructive/10 px-4 py-2 text-xs text-destructive" role="alert">
                {error}
              </p>
            ) : null}

            <div className="min-h-0 flex-1">
              {loading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">…</p>
              ) : (
                <MessageList
                  messages={messages}
                  currentUserId={user.id}
                  isAdmin={isAdmin}
                  replyTo={replyTo}
                  typingUsers={typingNames}
                  onReact={(m, e) => void handleReact(m, e)}
                  onEdit={(m) => {
                    setEditing(m);
                    setReplyTo(null);
                  }}
                  onDelete={(m) => void handleDelete(m)}
                  onReply={(m) => {
                    setReplyTo(m);
                    setEditing(null);
                  }}
                  onCancelReply={() => setReplyTo(null)}
                />
              )}
            </div>

            <Composer
              channelId={activeChannel.id}
              replyTo={replyTo}
              editing={editing}
              onSend={(body, att, reply) => void handleSend(body, att, reply)}
              onEditSave={(id, body) => void handleEditSave(id, body)}
              onCancelReply={() => setReplyTo(null)}
              onCancelEdit={() => setEditing(null)}
              onTypingStart={emitTypingStart}
              onTypingStop={emitTypingStop}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">{t('noChannels')}</p>
            {missions.length > 0 ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const first = missions[0]?.channels[0];
                  if (first) void selectChannel(first);
                }}
              >
                {missions[0]?.channels[0]?.name || '—'}
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
