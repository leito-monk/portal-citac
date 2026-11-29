'use client';

import { signOut } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { LogOut, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { initials } from '@/lib/utils';

interface UserMenuProps {
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  role?: string;
}

export function UserMenu({ name, email, avatarUrl, role }: UserMenuProps) {
  const t = useTranslations('common');
  const tDash = useTranslations('dashboard');

  const roleLabel = role ? tDash(`role.${role}`) : '';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t('profile')}
        >
          <Avatar className="h-8 w-8">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={name || ''} /> : null}
            <AvatarFallback>{initials(name || email || '?')}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="truncate">{name || email}</div>
          {roleLabel ? <div className="text-xs font-normal text-muted-foreground">{roleLabel}</div> : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href="/dashboard" className="flex items-center gap-2">
            <User aria-hidden />
            {t('profile')}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={() => signOut({ callbackUrl: '/' })}
        >
          <LogOut aria-hidden />
          {t('logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
