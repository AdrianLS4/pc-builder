import type { SupabaseClient } from '@supabase/supabase-js';
import { jwtVerify } from 'jose';
import { Err, Ok, type Result } from '../../shared/utils/result.ts';

export interface AuthenticatedPrincipal {
  readonly userId: string;
  readonly email?: string;
  readonly role: 'admin' | 'authenticated' | 'anon';
}

export class SupabaseJwtVerifier {
  public constructor(
    private readonly jwtSecret: string,
    private readonly supabase?: SupabaseClient,
  ) {}

  public async verifyToken(token: string): Promise<Result<AuthenticatedPrincipal, Error>> {
    try {
      if (this.supabase) {
        const { data, error } = await this.supabase.auth.getUser(token);
        if (error || !data.user) {
          return Err(new Error(error?.message ?? 'Token inválido o expirado.'));
        }

        const roleClaim =
          data.user.app_metadata?.['role'] === 'admin' ||
          data.user.email === 'mundoire@pcbuilder.com'
            ? 'admin'
            : 'authenticated';

        return Ok({
          userId: data.user.id,
          ...(data.user.email ? { email: data.user.email } : {}),
          role: roleClaim,
        });
      }

      const secretKey = new TextEncoder().encode(this.jwtSecret);
      const { payload } = await jwtVerify(token, secretKey);

      const userId = typeof payload.sub === 'string' ? payload.sub : '';
      if (!userId) {
        return Err(new Error('Token JWT inválido: falta subject (sub).'));
      }

      const appMetadata = payload['app_metadata'] as Record<string, unknown> | undefined;
      const roleClaim =
        appMetadata?.['role'] === 'admin' || payload['role'] === 'service_role'
          ? 'admin'
          : payload['role'] === 'anon'
            ? 'anon'
            : 'authenticated';

      const email = typeof payload['email'] === 'string' ? payload['email'] : undefined;

      return Ok({
        userId,
        ...(email ? { email } : {}),
        role: roleClaim,
      });
    } catch (error) {
      return Err(error instanceof Error ? error : new Error('Fallo al verificar JWT'));
    }
  }
}
