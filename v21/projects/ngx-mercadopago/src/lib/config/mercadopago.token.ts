import { InjectionToken } from '@angular/core';
import { MercadoPagoConfig } from '../models';

/**
 * Token de inyección para la configuración de Mercado Pago.
 *
 * @remarks
 * Se usa para proveer la configuración globalmente mediante `provideMercadoPago()`.
 * Nunca se instancia directamente; se inyecta vía DI.
 *
 * @example
 * ```typescript
 * // En app.config.ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideMercadoPago({ publicKey: 'TEST-xxxx' })
 *   ]
 * };
 * ```
 */
export const MERCADOPAGO_CONFIG = new InjectionToken<MercadoPagoConfig>(
  'MERCADOPAGO_CONFIG'
);
