import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PreferenceRequest, PreferenceResponse } from '../models';

/**
 * Servicio para comunicarse con el backend que crea preferencias de pago.
 *
 * @remarks
 * La creación de preferencias SIEMPRE debe hacerse en backend porque:
 * 1. Requiere el Access Token (secreto, NUNCA en frontend)
 * 2. El backend valida precios, stock, usuarios, etc.
 * 3. Previene manipulación de montos por el cliente
 *
 * Este servicio es agnóstico del backend: solo necesita una URL
 * que reciba un POST con PreferenceRequest y devuelva PreferenceResponse.
 *
 * Decisión técnica:
 * Se usa HttpClient (no fetch) para aprovechar interceptors de Angular,
 * manejo de errores con RxJS, y compatibilidad con SSR.
 */
@Injectable({ providedIn: 'root' })
export class MercadoPagoPreferenceService {
  private readonly http = inject(HttpClient);

  /**
   * Crea una preferencia de pago en el backend.
   *
   * @param backendUrl - URL del endpoint en tu backend (ej: /api/payments/preference)
   * @param request - Datos del item a pagar
   * @returns Observable con la respuesta que incluye el preferenceId
   *
   * @example
   * ```typescript
   * this.preferenceService
   *   .createPreference('https://api.miapp.com/payments/preference', {
   *     title: 'Producto Premium',
   *     quantity: 1,
   *     unitPrice: 2500.00,
   *     currencyId: 'ARS'
   *   })
   *   .subscribe({
   *     next: (res) => console.log('Preferencia:', res.preferenceId),
   *     error: (err) => console.error('Error:', err)
   *   });
   * ```
   */
  createPreference(
    backendUrl: string,
    request: PreferenceRequest
  ): Observable<PreferenceResponse> {
    return this.http.post<PreferenceResponse>(backendUrl, request);
  }

  /**
   * Consulta el estado de un pago en el backend.
   *
   * @param backendUrl - URL del endpoint (ej: /api/payments/status)
   * @param paymentId - ID del pago a consultar
   * @returns Observable con los datos del pago
   */
  getPaymentStatus(
    backendUrl: string,
    paymentId: string
  ): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(
      `${backendUrl}/${paymentId}`
    );
  }
}
