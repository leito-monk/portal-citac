import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { UserMenu } from '@/components/user-menu';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role?: string;
  } | null;
  pathname?: string;
}

const NAV_ITEMS: Array<{ href: string; key: string; adminOnly?: boolean }> = [
  { href: '/dashboard', key: 'dashboard' },
  { href: '/missions', key: 'missions' },
  { href: '/companies', key: 'companies' },
  { href: '/contacts', key: 'contacts' },
  { href: '/directives', key: 'directives' },
  { href: '/announcements', key: 'announcements' },
  { href: '/meetings', key: 'meetings' },
  { href: '/chat', key: 'chat' },
  { href: '/admin', key: 'admin', adminOnly: true }
];

export function Header({ user, pathname = '' }: HeaderProps) {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const isAdmin = user?.role === 'admin';

  const items = NAV_ITEMS.filter((i) => !i.adminOnly || isAdmin);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2 font-semibold">
            <span
              aria-hidden
              className="flex h-7 w-7 items-center justify-center rounded bg-citac-blue text-xs font-bold text-white"
            >
              C
            </span>
            <span className="hidden sm:inline">{tCommon('appName')}</span>
          </Link>
          {user ? (
            <nav aria-label="principal" className="hidden md:flex items-center gap-1">
              {items.map((item) => {
                const active =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-accent/10 hover:text-foreground'
                    )}
                  >
                    {t(item.key)}
                  </Link>
                );
              })}
            </nav>
          ) : (
            <nav aria-label="principal" className="hidden md:flex items-center gap-1">
              <Link
                href="/empresas"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent/10 hover:text-foreground"
              >
                {t('companies')}
              </Link>
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent/10 hover:text-foreground"
              >
                {tCommon('login')}
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          {user ? (
            <UserMenu
              name={user.name}
              email={user.email}
              avatarUrl={user.image}
              role={user.role}
            />
          ) : (
            <Button asChild size="sm" variant="accent">
              <Link href="/login">{tCommon('login')}</Link>
            </Button>
          )}
        </div>
      </div>
      {user ? (
        <nav aria-label="principal" className="md:hidden border-t overflow-x-auto">
          <div className="container flex gap-1 py-2">
            {items.map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent/10'
                  )}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
