import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideMercadoPago } from 'ngx-mp-payments';

import { routes } from './app.routes';

/**
 * Configuración de la aplicación demo.
 *
 * NOTA: La Public Key es segura para frontend. Es diferente del Access Token.
 * - Public Key: identifica tu aplicación ante MP (visible, OK en frontend)
 * - Access Token: permite operar (SECRETO, solo backend)
 *
 * Reemplaza 'TEST-xxxx...' con tu Public Key real de:
 * https://www.mercadopago.com/developers/panel/app
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),

    // ── Configuración de Mercado Pago ──
    provideMercadoPago({
      publicKey: 'TEST-xxxxxxx-xxxxx-xxxxxx-xxxxxx', // Reemplazar con tu Public Key
      locale: 'es-AR',
      advancedFraudPrevention: true,
    }),
  ],
};
