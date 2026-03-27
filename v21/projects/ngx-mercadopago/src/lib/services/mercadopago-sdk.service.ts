import { DOCUMENT } from '@angular/common';
import { inject, Injectable, NgZone, signal } from '@angular/core';
import { MERCADOPAGO_CONFIG } from '../config';
import { MercadoPagoConfig } from '../models';

/**
 * URL del SDK de Mercado Pago v2.
 * Siempre se carga desde el CDN oficial para garantizar integridad y actualizaciones.
 */
const MP_SDK_URL = 'https://sdk.mercadopago.com/js/v2';

/**
 * Interfaz que representa la instancia global de MercadoPago
 * cargada desde el SDK (window.MercadoPago).
 */
export interface MercadoPagoInstance {
  bricks: () => BricksBuilder;
  checkout: (config: Record<string, unknown>) => void;
  [key: string]: unknown;
}

export interface BricksBuilder {
  create: (
    brick: string,
    containerId: string,
    settings: Record<string, unknown>
  ) => Promise<BrickController>;
  isInitialized: () => boolean;
}

export interface BrickController {
  unmount: () => void;
  getFormData: () => Promise<Record<string, unknown>>;
}

/**
 * Servicio responsable de cargar el SDK de Mercado Pago
 * e inicializar la instancia principal.
 *
 * @remarks
 * - Carga el script de forma lazy (solo cuando se necesita).
 * - Garantiza una sola carga del SDK (singleton).
 * - Usa signals de Angular 21 para estado reactivo.
 * - Se ejecuta dentro de NgZone para correcta detección de cambios.
 *
 * Decisión técnica: Se carga el SDK desde CDN en vez de npm porque:
 * 1. Mercado Pago no provee un paquete npm oficial estable para el SDK de frontend.
 * 2. El CDN garantiza siempre la última versión compatible.
 * 3. Es la forma recomendada en la documentación oficial.
 */
@Injectable({ providedIn: 'root' })
export class MercadoPagoSdkService {
  private readonly config: MercadoPagoConfig = inject(MERCADOPAGO_CONFIG);
  private readonly document: Document = inject(DOCUMENT);
  private readonly ngZone: NgZone = inject(NgZone);

  /** Instancia de MercadoPago (null hasta que se carga el SDK) */
  private mpInstance: MercadoPagoInstance | null = null;

  /** Promesa de carga (para evitar cargas duplicadas) */
  private loadPromise: Promise<MercadoPagoInstance> | null = null;

  /** Signal reactivo: indica si el SDK está cargado */
  readonly isLoaded = signal(false);

  /** Signal reactivo: indica si hay un error de carga */
  readonly loadError = signal<string | null>(null);

  /**
   * Carga el SDK de Mercado Pago de forma lazy y retorna la instancia.
   *
   * @returns Promesa que resuelve con la instancia de MercadoPago
   * @throws Error si la Public Key no está configurada
   *
   * @example
   * ```typescript
   * const mp = await this.sdkService.load();
   * const bricks = mp.bricks();
   * ```
   */
  load(): Promise<MercadoPagoInstance> {
    // Si ya está cargado, retornar inmediatamente
    if (this.mpInstance) {
      return Promise.resolve(this.mpInstance);
    }

    // Si ya se está cargando, retornar la promesa existente (singleton)
    if (this.loadPromise) {
      return this.loadPromise;
    }

    if (!this.config.publicKey) {
      const error = 'ngx-mp-payments: publicKey es requerida en la configuración.';
      this.loadError.set(error);
      return Promise.reject(new Error(error));
    }

    this.loadPromise = new Promise<MercadoPagoInstance>((resolve, reject) => {
      // Ejecutar fuera de Angular zone para no disparar change detection innecesaria
      this.ngZone.runOutsideAngular(() => {
        // Verificar si el script ya está en el DOM
        const existingScript = this.document.querySelector(
          `script[src="${MP_SDK_URL}"]`
        );

        if (existingScript) {
          this.initializeInstance(resolve, reject);
          return;
        }

        const script = this.document.createElement('script');
        script.src = MP_SDK_URL;
        script.async = true;
        script.defer = true;

        script.onload = () => {
          this.initializeInstance(resolve, reject);
        };

        script.onerror = () => {
          const error =
            'ngx-mp-payments: No se pudo cargar el SDK de Mercado Pago desde el CDN.';
          this.ngZone.run(() => {
            this.loadError.set(error);
          });
          this.loadPromise = null;
          reject(new Error(error));
        };

        this.document.head.appendChild(script);
      });
    });

    return this.loadPromise;
  }

  /**
   * Retorna la instancia de MercadoPago si ya fue cargada.
   * @returns La instancia o null si aún no se cargó
   */
  getInstance(): MercadoPagoInstance | null {
    return this.mpInstance;
  }

  /**
   * Inicializa la instancia de MercadoPago una vez cargado el script.
   */
  private initializeInstance(
    resolve: (value: MercadoPagoInstance) => void,
    reject: (reason: Error) => void
  ): void {
    try {
      const windowRef = this.document.defaultView as Window & {
        MercadoPago?: new (
          publicKey: string,
          options?: Record<string, unknown>
        ) => MercadoPagoInstance;
      };

      if (!windowRef?.MercadoPago) {
        throw new Error(
          'ngx-mp-payments: window.MercadoPago no está disponible después de cargar el SDK.'
        );
      }

      const options: Record<string, unknown> = {};
      if (this.config.locale) {
        options['locale'] = this.config.locale;
      }
      if (this.config.advancedFraudPrevention !== undefined) {
        options['advancedFraudPrevention'] = this.config.advancedFraudPrevention;
      }

      this.mpInstance = new windowRef.MercadoPago(
        this.config.publicKey,
        options
      );

      this.ngZone.run(() => {
        this.isLoaded.set(true);
        this.loadError.set(null);
      });

      resolve(this.mpInstance);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error desconocido al inicializar MercadoPago';
      this.ngZone.run(() => {
        this.loadError.set(message);
      });
      this.loadPromise = null;
      reject(new Error(message));
    }
  }
}
