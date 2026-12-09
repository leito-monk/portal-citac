'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { api } from '@/components/api-client';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

const ROLES = ['admin', 'participante_ar', 'participante_cn', 'viewer'] as const;

interface UserRow {
  id: string;
  email: string | null;
  role: string;
}

export function UserRowActions({ user, currentUserId }: { user: UserRow; currentUserId: string }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);
  const [done, setDone] = React.useState(false);

  async function changeRole(role: string) {
    setSaving(true);
    setDone(false);
    try {
      await api(`/api/v1/admin/users/${user.id}`, { method: 'PATCH', body: { role } });
      setDone(true);
      router.refresh();
      setTimeout(() => setDone(false), 2000);
    } catch {
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={user.role} onValueChange={(v) => void changeRole(v)} disabled={saving}>
        <SelectTrigger className="h-8 w-44" aria-label={t('changeRole')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((r) => (
            <SelectItem key={r} value={r}>
              {r}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {done ? (
        <span className="inline-flex items-center gap-1 text-xs text-green-600">
          <Check className="h-3.5 w-3.5" aria-hidden /> {t('roleChanged')}
        </span>
      ) : null}
      {user.id === currentUserId ? (
        <span className="text-xs text-muted-foreground">(—)</span>
      ) : null}
    </div>
  );
}
