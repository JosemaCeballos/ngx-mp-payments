import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { MercadoPagoConfig } from '../models';
import { MERCADOPAGO_CONFIG } from './mercadopago.token';

/**
 * Provee la configuración de Mercado Pago a nivel de aplicación.
 *
 * @remarks
 * Esta función usa `makeEnvironmentProviders` de Angular 21, que es la forma
 * moderna y tree-shakeable de proveer configuración para librerías standalone.
 * No requiere NgModule.
 *
 * @param config - Configuración con la Public Key y opciones adicionales
 * @returns EnvironmentProviders para usar en `app.config.ts`
 *
 * @example
 * ```typescript
 * // app.config.ts
 * import { provideMercadoPago } from 'ngx-mp-payments';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     provideMercadoPago({
 *       publicKey: 'TEST-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
 *       locale: 'es-AR',
 *       advancedFraudPrevention: true
 *     })
 *   ]
 * };
 * ```
 */
export function provideMercadoPago(config: MercadoPagoConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: MERCADOPAGO_CONFIG,
      useValue: config,
    },
  ]);
}
