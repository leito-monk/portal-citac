import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import WeChat from 'next-auth/providers/wechat';
import { prisma } from '@/lib/prisma';

/**
 * NextAuth v5 — Google OAuth (PKCE) + WeChat (网站应用, QR), estrategia JWT.
 *
 * La identidad NO es el email: es la fila `Account(provider, providerAccountId)`.
 * - Google → providerAccountId = email (estable y único).
 * - WeChat → providerAccountId = unionid (estable entre apps del mismo Open
 *   Platform; WeChat no devuelve email).
 *
 * La cookie de sesión (`authjs.session-token`) se firma con AUTH_SECRET (HS256),
 * el mismo secreto que usa lib/jwt.ts, por lo que `getSessionUser()` puede
 * decodificarla sin next/headers (funciona en Next.js y en la app Express de tests).
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || ''
    }),
    WeChat({
      clientId: process.env.WECHAT_ID || '',
      clientSecret: process.env.WECHAT_SECRET || '',
      // 网站应用 (Website App): login web por QR con el teléfono.
      platformType: 'WebsiteApp'
    })
  ],
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  callbacks: {
    async jwt({ token, account, profile }) {
      // Solo en el primer callback (sign-in) hay `account`; en los refresh
      // `token.sub` ya apunta al usuario.
      if (account) {
        const provider = account.provider;
        let providerAccountId: string | undefined;
        if (provider === 'wechat') {
          // profile.id = unionid (ver provider wechat: profile(profile) → id: profile.unionid)
          providerAccountId = profile?.id ? String(profile.id) : undefined;
        } else if (account.email) {
          providerAccountId = String(account.email).toLowerCase();
        }

        if (providerAccountId) {
          const name = (profile?.name as string | undefined) || (token.name as string | undefined);
          const image = (profile?.image as string | undefined) || (token.picture as string | undefined);
          // Google sí devuelve email: lo mantenemos sincronizado en User.
          // WeChat no: User.email queda null.
          const email =
            provider === 'google' && account.email
              ? String(account.email).toLowerCase()
              : undefined;

          const linked = await prisma.account.upsert({
            where: { provider_providerAccountId: { provider, providerAccountId } },
            update: {},
            create: {
              provider,
              providerAccountId,
              user: {
                create: {
                  name: name || providerAccountId,
                  avatarUrl: image || null,
                  role: 'viewer',
                  ...(email ? { email } : {})
                }
              }
            }
          });

          const user = await prisma.user
            .update({
              where: { id: linked.userId },
              data: {
                name: name || undefined,
                avatarUrl: image || undefined,
                ...(email ? { email } : {})
              }
            })
            .catch(() => null);
          if (user) {
            token.sub = user.id;
            token.email = user.email;
            token.role = user.role;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.sub as string) || '';
        (session.user as { role?: string }).role = (token.role as string) || 'viewer';
      }
      return session;
    }
  }
});
