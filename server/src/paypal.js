import crypto from 'node:crypto';

const PAYPAL_BASE_URLS = {
  sandbox: 'https://api-m.sandbox.paypal.com',
  live: 'https://api-m.paypal.com',
};

export function getPayPalConfig(db) {
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get('paypal');
  const saved = row ? JSON.parse(row.value_json) : {};
  const storeRow = db.prepare('SELECT value_json FROM settings WHERE key = ?').get('store');
  const storeSaved = storeRow ? JSON.parse(storeRow.value_json) : {};

  const envMode = (process.env.PAYPAL_MODE || '').trim().toLowerCase();
  const savedMode = (saved.mode || '').trim().toLowerCase();
  const mode =
    savedMode && savedMode !== 'demo'
      ? savedMode
      : envMode === 'sandbox' || envMode === 'live'
        ? envMode
        : savedMode || 'demo';

  const clientId = (saved.clientId || process.env.PAYPAL_CLIENT_ID || '').trim();
  const clientSecret = (saved.clientSecret || process.env.PAYPAL_CLIENT_SECRET || '').trim();
  const webhookId = (saved.webhookId || process.env.PAYPAL_WEBHOOK_ID || '').trim();
  const currency = (saved.currency || process.env.PAYPAL_CURRENCY || 'USD').toUpperCase();
  const enabled = saved.enabled !== undefined ? Boolean(saved.enabled) : true;
  const expressCheckoutEnabled =
    saved.expressCheckoutEnabled !== undefined ? Boolean(saved.expressCheckoutEnabled) : true;
  const brandName = (saved.brandName || storeSaved.name || storeSaved.storeName || 'AutoTransPro').trim();

  const isConfigured = Boolean(clientId && clientSecret && (mode === 'sandbox' || mode === 'live'));

  return {
    mode,
    clientId,
    clientSecret,
    webhookId,
    currency,
    enabled,
    expressCheckoutEnabled,
    brandName,
    isConfigured,
    effectiveMode: isConfigured ? mode : 'demo',
  };
}

export function getPublicPayPalConfig(db) {
  const cfg = getPayPalConfig(db);
  return {
    enabled: cfg.enabled,
    expressCheckoutEnabled: cfg.expressCheckoutEnabled,
    mode: cfg.mode,
    effectiveMode: cfg.effectiveMode,
    isConfigured: cfg.isConfigured,
    clientId: cfg.isConfigured ? cfg.clientId : '',
    currency: cfg.currency,
    brandName: cfg.brandName,
  };
}

export function getAdminPayPalConfig(db) {
  const cfg = getPayPalConfig(db);
  return {
    ...cfg,
    hasClientSecret: Boolean(cfg.clientSecret),
    clientSecretMasked: cfg.clientSecret
      ? `${cfg.clientSecret.slice(0, 4)}${'•'.repeat(Math.max(8, cfg.clientSecret.length - 8))}${cfg.clientSecret.slice(-4)}`
      : '',
  };
}

async function getAccessToken(cfg) {
  const baseUrl = PAYPAL_BASE_URLS[cfg.mode] || PAYPAL_BASE_URLS.sandbox;
  const auth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64');

  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.message || 'Failed to authenticate with PayPal API');
  }
  return { accessToken: data.access_token, baseUrl };
}

export async function testPayPalConnection(cfg) {
  if (!cfg.clientId || !cfg.clientSecret) {
    return {
      ok: false,
      mode: cfg.mode,
      message: '尚未填写 PayPal Client ID 或 Client Secret，当前处于预留演示模式。',
    };
  }
  if (cfg.mode === 'demo') {
    return {
      ok: false,
      mode: 'demo',
      message: '当前模式为 Demo 演示模式；请切换为 Sandbox 或 Live 后再测试真实连通性。',
    };
  }
  try {
    const { baseUrl } = await getAccessToken(cfg);
    return {
      ok: true,
      mode: cfg.mode,
      endpoint: baseUrl,
      message: `PayPal ${cfg.mode.toUpperCase()} OAuth2 凭证验证成功！`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: cfg.mode,
      message: `连接失败: ${err.message}`,
    };
  }
}

export async function createPayPalOrder(cfg, order) {
  // Reserved Demo Simulation Mode when real PayPal credentials are not yet provided
  if (!cfg.isConfigured) {
    const demoPayPalOrderId = `PP-DEMO-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    return {
      mode: 'demo',
      paypalOrderId: demoPayPalOrderId,
      status: 'CREATED',
      approvalNote: 'PayPal credentials are reserved. Running in simulated PayPal Checkout mode.',
    };
  }

  const { accessToken, baseUrl } = await getAccessToken(cfg);
  const items = JSON.parse(order.items_json || '[]');
  const currency = cfg.currency || 'USD';

  const normalizedItems = items.map((item) => {
    const unitCents = Math.max(0, Math.round(Number(item.unitPrice || 0) * 100));
    const quantity = Math.max(1, Number(item.quantity || 1));
    return {
      name: `${item.title}${item.variantName ? ` (${item.variantName})` : ''}`.slice(0, 120),
      unitCents,
      quantity,
      unit_amount: { currency_code: currency, value: (unitCents / 100).toFixed(2) },
    };
  });

  const itemTotalCents = normalizedItems.reduce((sum, it) => sum + it.unitCents * it.quantity, 0);
  const shippingCents = Math.max(0, Math.round(Number(order.shipping_fee || 0) * 100));
  const discountCents = Math.max(0, Math.round(Number(order.discount_amount || 0) * 100));
  const grandTotalCents = Math.max(1, itemTotalCents + shippingCents - discountCents);

  const itemTotal = (itemTotalCents / 100).toFixed(2);
  const shippingTotal = (shippingCents / 100).toFixed(2);
  const discountTotal = (discountCents / 100).toFixed(2);
  const grandTotal = (grandTotalCents / 100).toFixed(2);

  const payload = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: order.order_number,
        custom_id: order.order_number,
        description: `${cfg.brandName} Order ${order.order_number}`.slice(0, 127),
        amount: {
          currency_code: currency,
          value: grandTotal,
          breakdown: {
            item_total: { currency_code: currency, value: itemTotal },
            shipping: { currency_code: currency, value: shippingTotal },
            ...(discountCents > 0
              ? { discount: { currency_code: currency, value: discountTotal } }
              : {}),
          },
        },
        items: normalizedItems.map(({ name, unit_amount, quantity }) => ({
          name,
          unit_amount,
          quantity: String(quantity),
        })),
      },
    ],
    application_context: {
      brand_name: cfg.brandName.slice(0, 127),
      shipping_preference: 'NO_SHIPPING',
      user_action: 'PAY_NOW',
    },
  };

  const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data.id) {
    const detailMsg = data.details?.[0]?.description || data.details?.[0]?.issue;
    throw new Error(detailMsg ? `${data.message}: ${detailMsg}` : data.message || 'PayPal create order failed');
  }

  return {
    mode: cfg.mode,
    paypalOrderId: data.id,
    status: data.status,
    raw: data,
  };
}

export async function capturePayPalOrder(cfg, paypalOrderId) {
  if (!cfg.isConfigured || paypalOrderId.startsWith('PP-DEMO-')) {
    return {
      mode: 'demo',
      paypalOrderId,
      captureId: `CAP-DEMO-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      status: 'COMPLETED',
    };
  }

  const { accessToken, baseUrl } = await getAccessToken(cfg);
  const response = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const data = await response.json();

  if (!response.ok && data.details?.[0]?.issue === 'ORDER_ALREADY_CAPTURED') {
    const checkResp = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const existing = await checkResp.json();
    const existingCaptureId =
      existing.purchase_units?.[0]?.payments?.captures?.[0]?.id || `CAP-${paypalOrderId}`;
    if (checkResp.ok && existing.status === 'COMPLETED') {
      return {
        mode: cfg.mode,
        paypalOrderId: existing.id || paypalOrderId,
        captureId: existingCaptureId,
        status: 'COMPLETED',
        raw: existing,
      };
    }
  }

  if (!response.ok || data.status !== 'COMPLETED') {
    const detailMsg = data.details?.[0]?.description || data.details?.[0]?.issue;
    throw new Error(
      detailMsg
        ? `${data.message || 'PayPal capture failed'}: ${detailMsg}`
        : data.message || `PayPal capture failed (status: ${data.status || response.status})`
    );
  }

  const captureId =
    data.purchase_units?.[0]?.payments?.captures?.[0]?.id || `CAP-${paypalOrderId}`;

  return {
    mode: cfg.mode,
    paypalOrderId: data.id,
    captureId,
    status: data.status,
    raw: data,
  };
}

export async function verifyPayPalWebhookSignature(cfg, headers, webhookEvent) {
  if (!cfg.isConfigured) {
    return { verified: false, reason: 'PayPal is not configured in sandbox/live mode.' };
  }
  if (!cfg.webhookId) {
    return { verified: false, reason: 'PayPal Webhook ID is not configured.' };
  }

  const transmissionId = headers['paypal-transmission-id'];
  const transmissionTime = headers['paypal-transmission-time'];
  const certUrl = headers['paypal-cert-url'];
  const authAlgo = headers['paypal-auth-algo'];
  const transmissionSig = headers['paypal-transmission-sig'];

  if (!transmissionId || !transmissionTime || !certUrl || !authAlgo || !transmissionSig) {
    return { verified: false, reason: 'Missing required PayPal signature headers.' };
  }

  const { accessToken, baseUrl } = await getAccessToken(cfg);
  const response = await fetch(`${baseUrl}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      auth_algo: authAlgo,
      cert_url: certUrl,
      transmission_id: transmissionId,
      transmission_sig: transmissionSig,
      transmission_time: transmissionTime,
      webhook_id: cfg.webhookId,
      webhook_event: webhookEvent,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.verification_status !== 'SUCCESS') {
    return {
      verified: false,
      reason: `PayPal signature verification failed (${data.verification_status || response.status})`,
    };
  }
  return { verified: true };
}
