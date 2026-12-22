/**
 * Copyright (c) 2026 Adrian Sandoval. All Rights Reserved.
 * Proprietary & Confidential — Licensed under backend/LICENSE.
 * Unauthorized copying, redistribution, or source transfer is strictly prohibited.
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { buildRequestContainer } from './dependencies.ts';
import type { AppEnv } from './middlewares/auth.middleware.ts';
import { v1Router } from './v1/router.ts';

const app = new Hono<AppEnv>();

app.use('*', cors());

app.use('*', async (c, next) => {
  c.set('container', buildRequestContainer(c.env, true));
  await next();
});

app.get('/health', (c) =>
  c.json({
    status: 'ok',
    runtime: 'cloudflare-workers',
    environment: c.env?.ENVIRONMENT ?? 'development',
  }),
);

app.route('/api/v1', v1Router);

export default app;
