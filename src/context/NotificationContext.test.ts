import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFICATION_ROLE_META,
  createNotificationRecord,
} from './NotificationContext.tsx';

test('createNotificationRecord tags notifications with role, defaults, and ISO timestamp', () => {
  const ok = createNotificationRecord({
    role: 'catalog',
    variant: 'success',
    title: '  Artículo guardado  ',
    description: '  Ryzen 5 7600X agregado  ',
  });

  assert.equal(ok.role, 'catalog');
  assert.equal(ok.variant, 'success');
  assert.equal(ok.title, 'Artículo guardado');
  assert.equal(ok.description, 'Ryzen 5 7600X agregado');
  assert.equal(ok.durationMs, 4200);
  assert.ok(Date.parse(ok.createdAt) > 0);

  const err = createNotificationRecord({
    role: 'security',
    variant: 'error',
    title: 'Contraseña incorrecta',
  });
  assert.equal(err.durationMs, 5800);
  assert.equal(err.description, undefined);
});

test('NOTIFICATION_ROLE_META defines labels for all supported roles', () => {
  assert.equal(NOTIFICATION_ROLE_META.catalog.label, 'Catálogo');
  assert.equal(NOTIFICATION_ROLE_META.security.label, 'Seguridad');
  assert.equal(NOTIFICATION_ROLE_META.settings.label, 'Configuración');
  assert.equal(NOTIFICATION_ROLE_META.builder.label, 'Ensamble');
  assert.equal(NOTIFICATION_ROLE_META.system.label, 'Sistema');
});
