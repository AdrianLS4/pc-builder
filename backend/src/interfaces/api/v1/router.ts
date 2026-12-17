import { Hono } from 'hono';
import type { AppEnv } from '../middlewares/auth.middleware.ts';
import { adminRoutes } from './endpoints/admin.routes.ts';
import { authRoutes, sessionRoutes } from './endpoints/auth.routes.ts';
import { hardwareRoutes } from './endpoints/hardware.routes.ts';
import { publicSettingsRoutes } from './endpoints/settings.routes.ts';

export const v1Router = new Hono<AppEnv>();

v1Router.route('/auth', authRoutes);
v1Router.route('/session', sessionRoutes);
v1Router.route('/hardware', hardwareRoutes);
v1Router.route('/admin', adminRoutes);
v1Router.route('/public/settings', publicSettingsRoutes);
