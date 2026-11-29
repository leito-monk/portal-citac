import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { prisma } from '@/lib/prisma';

/**
 * NextAuth v5 — Google OAuth (PKCE), estrategia JWT.
 *
 * La cookie de sesión (`authjs.session-token`) se firma con AUTH_SECRET (HS256),
 * el mismo secreto que usa lib/jwt.ts, por lo que `getSessionUser()` puede
 * decodificarla sin next/headers (funciona en Next.js y en la app Express de tests).
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      // El email de Google es la clave de identidad: permitimos vincular
      // la cuenta con el usuario existente aunque el provider cambie.
      allowDangerousEmailAccountLinking: true
    })
  ],
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account?.email) {
        const email = String(account.email).toLowerCase();
        const user = await prisma.user.upsert({
          where: { email },
          update: {
            name: (profile?.name as string) || token.name || undefined,
            avatarUrl: (profile?.picture as string) || token.picture || undefined
          },
          create: {
            email,
            name: (profile?.name as string) || email,
            avatarUrl: (profile?.picture as string) || null,
            role: 'viewer'
          }
        });
        token.sub = user.id;
        token.email = user.email;
        token.role = user.role;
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
