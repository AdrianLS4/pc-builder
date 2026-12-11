import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';
import { createSupabaseClient } from '../../../../core/database.ts';
import type { AppEnv } from '../../middlewares/auth.middleware.ts';

const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/login', zValidator('json', LoginRequestSchema), async (c) => {
  const { email, password } = c.req.valid('json');
  const supabase = createSupabaseClient(c.env);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.session) {
    return c.json({ error: error?.message ?? 'Credenciales inválidas.' }, 401);
  }

  return c.json({
    data: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    },
  });
});

export const sessionRoutes = new Hono<AppEnv>();

sessionRoutes.post('/anonymous', async (c) => {
  const supabase = createSupabaseClient(c.env);
  const { data, error } = await supabase.auth.signInAnonymously();

  if (error || !data.session) {
    return c.json({ error: error?.message ?? 'No se pudo iniciar sesión anónima.' }, 400);
  }

  return c.json({
    data: {
      accessToken: data.session.access_token,
      expiresAt: data.session.expires_at,
      userId: data.user?.id,
    },
  });
});
