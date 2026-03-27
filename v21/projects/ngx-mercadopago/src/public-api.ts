/*
 * Public API Surface of ngx-mp-payments
 *
 * Esta librería provee integración con Mercado Pago para Angular 21+.
 * Soporta Checkout Bricks (Payment, Card, Wallet) y Checkout Pro.
 *
 * Uso básico:
 * 1. Proveer configuración: provideMercadoPago({ publicKey: '...' })
 * 2. Usar componentes: <mp-checkout-brick>, <mp-payment-button>, <mp-status-screen>
 * 3. O usar servicios directamente: MercadoPagoPaymentService
 */

// ── Modelos e Interfaces ──────────────────────────────
export * from './lib/models';

// ── Configuración y Provider ──────────────────────────
export * from './lib/config';

// ── Servicios ─────────────────────────────────────────
export * from './lib/services';

// ── Componentes ───────────────────────────────────────
export * from './lib/components';
