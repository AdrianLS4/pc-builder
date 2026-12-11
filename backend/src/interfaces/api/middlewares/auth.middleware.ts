import type { MiddlewareHandler } from 'hono';
import type { CloudflareBindings } from '../../../core/config.ts';
import { buildRequestContainer, type HonoVariables } from '../dependencies.ts';

export type AppEnv = {
  Bindings: CloudflareBindings;
  Variables: HonoVariables;
};

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: 'Falta token Bearer de autorización.' }, 401);
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const container = c.get('container');
  const result = await container.jwtVerifier.verifyToken(token);

  if (!result.ok) {
    return c.json({ error: result.error.message }, 401);
  }

  c.set('principal', result.value);
  await next();
};

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const principal = c.get('principal');
  if (!principal || principal.role !== 'admin') {
    return c.json({ error: 'Acceso denegado: se requieren privilegios de administrador.' }, 403);
  }

  // Upgrade container to service_role for admin write operations
  c.set('container', buildRequestContainer(c.env, true));
  await next();
};
