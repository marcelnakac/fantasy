import { createHash } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { isAdult } from '@/lib/age'
import { pool } from '@/lib/db'
import { LEGAL } from '@/lib/legal'
import { rateLimit } from '@/lib/rate-limit'

export const auth = betterAuth({
  database: pool,
  user: {
    additionalFields: {
      termsAcceptedAt: { type: 'date', required: false, input: false },
      termsVersion: { type: 'string', required: false, input: false },
      ageConfirmedAt: { type: 'date', required: false, input: false },
    },
    deleteUser: { enabled: true },
  },
  hooks: {
    // Server-side age gate and consent: the client form is never trusted.
    before: createAuthMiddleware(async (ctx) => {
      // Per-account limits on top of the per-IP limits below: stop credential guessing
      // against one e-mail from many addresses, and mass sign-ups for one e-mail.
      if (ctx.path === '/sign-in/email' || ctx.path === '/sign-up/email') {
        const rawEmail = (ctx.body as { email?: unknown } | undefined)?.email
        if (typeof rawEmail === 'string' && rawEmail.length > 0 && rawEmail.length <= 320) {
          const isSignIn = ctx.path === '/sign-in/email'
          const digest = createHash('sha256').update(rawEmail.trim().toLowerCase()).digest('hex')
          const result = await rateLimit(
            `${isSignIn ? 'login' : 'register'}-email:${digest}`,
            isSignIn ? 8 : 3,
            isSignIn ? 15 * 60 : 60 * 60,
          )
          if (!result.allowed) {
            throw new APIError('TOO_MANY_REQUESTS', {
              message: 'RATE_LIMITED',
              retryAfter: result.retryAfter,
            })
          }
        }
      }
      if (ctx.path !== '/sign-up/email') return
      const body = (ctx.body ?? {}) as { birthDate?: unknown; acceptTerms?: unknown }
      if (body.acceptTerms !== true) {
        throw new APIError('BAD_REQUEST', { message: 'TERMS_NOT_ACCEPTED' })
      }
      if (!isAdult(body.birthDate, LEGAL.minAge)) {
        throw new APIError('BAD_REQUEST', { message: 'AGE_REQUIREMENT_NOT_MET' })
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const now = new Date()
          return {
            data: {
              ...user,
              termsAcceptedAt: now,
              ageConfirmedAt: now,
              termsVersion: LEGAL.termsVersion,
            },
          }
        },
      },
    },
  },
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL
            ? [`https://${process.env.VERCEL_URL}`]
            : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    window: 60,
    max: 60,
    customRules: {
      '/sign-up/email': { window: 60 * 60, max: 5 },
      '/sign-in/email': { window: 5 * 60, max: 10 },
    },
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['x-vercel-forwarded-for', 'x-forwarded-for'],
    },
    ...(process.env.NODE_ENV === 'development'
      ? {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        }
      : {}),
  },
})
