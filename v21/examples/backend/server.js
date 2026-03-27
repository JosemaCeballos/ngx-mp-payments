/**
 * Backend de ejemplo para ngx-mp-payments
 *
 * IMPORTANTE - SEGURIDAD:
 * ========================
 * - El Access Token NUNCA debe exponerse en el frontend.
 * - Este servidor es quien se comunica con la API de Mercado Pago.
 * - Todas las operaciones sensibles (crear preferencias, procesar pagos,
 *   consultar estados) se hacen aquí.
 * - En producción, usar variables de entorno (process.env) para el token.
 * - Implementar rate limiting, autenticación y validación de datos.
 *
 * Flujo de pago:
 * 1. Frontend envía datos del producto → POST /api/payments/preference
 * 2. Backend crea preferencia en MP con Access Token → retorna preferenceId
 * 3. Frontend renderiza brick/checkout con el preferenceId
 * 4. Usuario completa pago en el brick
 * 5. Brick envía datos del pago → POST /api/payments/process
 * 6. Backend procesa pago en MP → retorna resultado
 * 7. MP envía webhook → POST /api/webhooks/mercadopago (confirmación asíncrona)
 */

const express = require('express');
const cors = require('cors');
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');

const app = express();
const PORT = process.env.PORT || 3000;

// ──────────────────────────────────────────────────────────────
// CONFIGURACIÓN
// ──────────────────────────────────────────────────────────────

/**
 * Access Token de Mercado Pago.
 *
 * CRÍTICO: En producción SIEMPRE usar variable de entorno:
 *   process.env.MP_ACCESS_TOKEN
 *
 * El Access Token:
 * - Es SECRETO (equivalente a una contraseña)
 * - Permite crear cobros, ver datos de pagos, hacer reembolsos
 * - Si se filtra, un atacante puede operar con tu cuenta
 *
 * Se obtiene desde: https://www.mercadopago.com/developers/panel/app
 * Hay tokens de TEST y de PRODUCCIÓN - usar el correcto según el entorno.
 */
const ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN || 'TEST-xxxxxxx-xxxxx-xxxxxx-xxxxxx';

const mpClient = new MercadoPagoConfig({
  accessToken: ACCESS_TOKEN,
});

const preferenceClient = new Preference(mpClient);
const paymentClient = new Payment(mpClient);

// ──────────────────────────────────────────────────────────────
// MIDDLEWARES
// ──────────────────────────────────────────────────────────────

app.use(express.json());

// CORS: En producción, restringir al dominio del frontend
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ──────────────────────────────────────────────────────────────
// ENDPOINTS
// ──────────────────────────────────────────────────────────────

/**
 * POST /api/payments/preference
 *
 * Crea una preferencia de pago en Mercado Pago.
 *
 * Body esperado (PreferenceRequest):
 * {
 *   title: string,
 *   description?: string,
 *   quantity: number,
 *   unitPrice: number,
 *   currencyId?: string,
 *   externalReference?: string,
 *   pictureUrl?: string,
 *   metadata?: object
 * }
 *
 * Retorna (PreferenceResponse):
 * {
 *   preferenceId: string,
 *   initPoint: string,
 *   sandboxInitPoint: string
 * }
 */
app.post('/api/payments/preference', async (req, res) => {
  try {
    const { title, description, quantity, unitPrice, currencyId, externalReference, pictureUrl, metadata } = req.body;

    // ── Validaciones del backend (CRÍTICO) ──
    // NUNCA confiar en los datos del frontend.
    // Validar precios contra tu base de datos.
    if (!title || !quantity || !unitPrice) {
      return res.status(400).json({
        error: 'Campos requeridos: title, quantity, unitPrice',
      });
    }

    if (quantity < 1 || unitPrice <= 0) {
      return res.status(400).json({
        error: 'quantity debe ser >= 1 y unitPrice debe ser > 0',
      });
    }

    // TODO en producción:
    // 1. Verificar que el precio coincide con tu DB
    // 2. Verificar stock disponible
    // 3. Autenticar al usuario
    // 4. Registrar la intención de pago en tu DB

    const preferenceData = {
      items: [
        {
          title,
          description: description || '',
          quantity: Number(quantity),
          unit_price: Number(unitPrice),
          currency_id: currencyId || 'ARS',
          picture_url: pictureUrl || '',
        },
      ],
      // URLs de retorno después del pago (Checkout Pro)
      back_urls: {
        success: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/payment/success`,
        failure: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/payment/failure`,
        pending: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/payment/pending`,
      },
      // Referencia para vincular con tu sistema
      external_reference: externalReference || `order-${Date.now()}`,
      // URL para webhooks (notificaciones de MP)
      notification_url: `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/webhooks/mercadopago`,
      // Metadatos adicionales
      metadata: metadata || {},
    };

    const preference = await preferenceClient.create({ body: preferenceData });

    res.json({
      preferenceId: preference.id,
      initPoint: preference.init_point,
      sandboxInitPoint: preference.sandbox_init_point,
    });
  } catch (error) {
    console.error('Error creando preferencia:', error);
    res.status(500).json({
      error: 'Error al crear la preferencia de pago',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

/**
 * POST /api/payments/process
 *
 * Procesa un pago con los datos del formulario del Brick.
 * Este endpoint recibe los datos encriptados de la tarjeta
 * desde el Payment Brick.
 *
 * Body: datos del formulario del brick (token, payment_method_id, issuer_id, etc.)
 *
 * ⚠️ Los datos de tarjeta llegan tokenizados (token).
 * NUNCA se reciben ni almacenan datos de tarjeta en texto plano.
 */
app.post('/api/payments/process', async (req, res) => {
  try {
    const {
      token,
      issuer_id,
      payment_method_id,
      transaction_amount,
      installments,
      payer,
    } = req.body;

    // Validaciones
    if (!token || !payment_method_id || !transaction_amount) {
      return res.status(400).json({
        error: 'Datos de pago incompletos',
      });
    }

    // TODO en producción:
    // 1. Verificar el monto contra tu DB (prevenir manipulación)
    // 2. Verificar que la orden existe y está pendiente
    // 3. Aplicar idempotency key para evitar cobros duplicados

    const paymentData = {
      token,
      issuer_id: issuer_id ? String(issuer_id) : undefined,
      payment_method_id,
      transaction_amount: Number(transaction_amount),
      installments: Number(installments) || 1,
      payer: {
        email: payer?.email,
        identification: payer?.identification,
      },
    };

    const payment = await paymentClient.create({
      body: paymentData,
      requestOptions: {
        // Idempotency key para evitar cobros duplicados
        // En producción, usar un UUID vinculado a la orden
        idempotencyKey: `payment-${Date.now()}`,
      },
    });

    res.json({
      id: String(payment.id),
      status: payment.status,
      statusDetail: payment.status_detail,
      paymentMethodId: payment.payment_method_id,
      paymentTypeId: payment.payment_type_id,
    });
  } catch (error) {
    console.error('Error procesando pago:', error);
    res.status(500).json({
      error: 'Error al procesar el pago',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

/**
 * GET /api/payments/status/:paymentId
 *
 * Consulta el estado de un pago.
 */
app.get('/api/payments/status/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;
    const payment = await paymentClient.get({ id: paymentId });

    res.json({
      id: String(payment.id),
      status: payment.status,
      statusDetail: payment.status_detail,
      externalReference: payment.external_reference,
      paymentMethodId: payment.payment_method_id,
      paymentTypeId: payment.payment_type_id,
      transactionAmount: payment.transaction_amount,
      dateCreated: payment.date_created,
      dateApproved: payment.date_approved,
    });
  } catch (error) {
    console.error('Error consultando pago:', error);
    res.status(500).json({
      error: 'Error al consultar el estado del pago',
    });
  }
});

/**
 * POST /api/webhooks/mercadopago
 *
 * Webhook para recibir notificaciones de Mercado Pago.
 *
 * CONCEPTOS CLAVE:
 * ================
 * - Mercado Pago envía notificaciones asíncronas cuando cambia el estado de un pago.
 * - Son CRÍTICOS para confirmar pagos (el frontend puede cerrarse antes de confirmar).
 * - Se deben validar con el header x-signature (HMAC) para evitar ataques.
 * - Siempre responder 200 OK rápidamente (procesar en background si es necesario).
 * - MP reintenta si no recibe 200 (hasta 3 reintentos).
 *
 * Tipos de notificación:
 * - payment: Cambio de estado en un pago
 * - merchant_order: Cambio en una orden
 * - chargebacks: Contracargos
 *
 * En producción:
 * 1. Validar la firma HMAC del header x-signature
 * 2. Consultar el pago directamente a la API de MP (no confiar solo en el webhook)
 * 3. Actualizar el estado en tu base de datos
 * 4. Enviar email/notificación al usuario
 * 5. Procesar en background (cola de mensajes) si es pesado
 */
app.post('/api/webhooks/mercadopago', async (req, res) => {
  // Responder 200 inmediatamente (MP espera respuesta rápida)
  res.sendStatus(200);

  try {
    const { type, data } = req.body;

    if (type === 'payment') {
      const paymentId = data?.id;

      if (paymentId) {
        // Consultar el pago directamente a MP para confirmar
        // (no confiar solo en los datos del webhook)
        const payment = await paymentClient.get({ id: paymentId });

        console.log(`Webhook: Pago ${paymentId} - Estado: ${payment.status}`);

        // TODO en producción:
        // 1. Actualizar estado del pedido en tu DB
        // 2. Si status === 'approved': liberar producto/servicio
        // 3. Enviar email de confirmación
        // 4. Registrar en log de auditoría
      }
    }
  } catch (error) {
    // No retornar error (ya respondimos 200)
    console.error('Error procesando webhook:', error);
  }
});

// ──────────────────────────────────────────────────────────────
// SERVER
// ──────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`✅ Backend de Mercado Pago corriendo en http://localhost:${PORT}`);
  console.log(`📋 Endpoints disponibles:`);
  console.log(`   POST /api/payments/preference  - Crear preferencia`);
  console.log(`   POST /api/payments/process      - Procesar pago (brick)`);
  console.log(`   GET  /api/payments/status/:id   - Consultar estado`);
  console.log(`   POST /api/webhooks/mercadopago  - Webhook de MP`);
});
