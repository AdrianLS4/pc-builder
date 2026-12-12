import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SELLER_WHATSAPP_NUMBER,
  buildSellerWhatsAppMessage,
  buildSellerWhatsAppUrl,
} from './whatsappShare.ts';
import type { BuildConfiguration } from '../types/pcBuilder.ts';

describe('WhatsApp Seller Share Formatter', () => {
  const sampleBuild: BuildConfiguration = {
    cpu: {
      id: 'cpu-1',
      name: 'AMD Ryzen 5 7600',
      brand: 'AMD',
      category: 'cpu',
      priceUSD: 199,
      imageIcon: 'cpu',
      specs: { socket: 'AM5' },
      description: '',
    },
    motherboard: null,
    gpu: {
      id: 'gpu-1',
      name: 'NVIDIA RTX 4070 Super',
      brand: 'NVIDIA',
      category: 'gpu',
      priceUSD: 599,
      imageIcon: 'gpu',
      specs: { vramGB: 12 },
      description: '',
    },
    ram: null,
    storage: null,
    cooler: null,
    psu: null,
    case: null,
  };

  it('targets exact seller phone 584241734756 and includes build summary + share URL', () => {
    const shareUrl = 'https://rigbuilder.app/list/abc12345';
    const message = buildSellerWhatsAppMessage({
      buildName: 'Setup Gamer 1440p',
      build: sampleBuild,
      grandTotalUsd: 808,
      includeAssemblyService: true,
      shareUrl,
      aiScoreOutOf10: 9.1,
    });

    assert.ok(message.includes('*Ensamble:* Setup Gamer 1440p'));
    assert.ok(message.includes('AMD Ryzen 5 7600 ($199)'));
    assert.ok(message.includes('NVIDIA RTX 4070 Super ($599)'));
    assert.ok(message.includes('*Score Ángel de la Guarda:* 9.1/10'));
    assert.ok(message.includes('+$10 USD'));
    assert.ok(message.includes('*Total estimado:* $808 USD'));
    assert.ok(message.includes(shareUrl));

    const url = buildSellerWhatsAppUrl({
      buildName: 'Setup Gamer 1440p',
      build: sampleBuild,
      grandTotalUsd: 808,
      includeAssemblyService: true,
      shareUrl,
      aiScoreOutOf10: 9.1,
    });

    assert.ok(url.startsWith(`https://wa.me/${SELLER_WHATSAPP_NUMBER}?text=`));
    assert.ok(url.includes(encodeURIComponent(shareUrl)));
  });

  it('warns the seller and caps a stale AI score for a KF processor without GPU', () => {
    const build: BuildConfiguration = {
      ...sampleBuild,
      cpu: { ...sampleBuild.cpu!, name: 'Intel Core i9-12900KF', specs: { hasIntegratedGraphics: false } },
      gpu: null,
    };
    const message = buildSellerWhatsAppMessage({
      buildName: 'Sin video', build, grandTotalUsd: 355,
      includeAssemblyService: false, shareUrl: 'https://example.com/list/a', aiScoreOutOf10: 7.5,
    });
    assert.match(message, /4\.5\/10/);
    assert.match(message, /Falta una tarjeta gráfica dedicada/);
  });
});
