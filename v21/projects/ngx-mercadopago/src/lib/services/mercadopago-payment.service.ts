import { inject, Injectable, NgZone, signal } from '@angular/core';
import {
  BrickConfig,
  BrickError,
  CheckoutState,
  PaymentResult,
} from '../models';
import {
  BrickController,
  MercadoPagoSdkService,
} from './mercadopago-sdk.service';

/**
 * Servicio principal de pagos — Patrón Facade.
 *
 * @remarks
 * Actúa como fachada sobre el SDK de MP, exponiendo una API limpia
 * y Angular-friendly para:
 * - Renderizar Checkout Bricks
 * - Gestionar el ciclo de vida del checkout
 * - Manejar estados reactivos con signals
 *
 * Decisión técnica (Facade Pattern):
 * Se encapsulan todas las interacciones con el SDK detrás de este servicio
 * para que los componentes no dependan directamente del SDK. Esto permite:
 * 1. Cambiar la versión del SDK sin afectar componentes
 * 2. Testear con mocks fácilmente
 * 3. Centralizar manejo de errores
 * 4. Mantener lógica de negocio separada de la UI
 */
@Injectable({ providedIn: 'root' })
export class MercadoPagoPaymentService {
  private readonly sdkService = inject(MercadoPagoSdkService);
  private readonly ngZone = inject(NgZone);

  /** Controladores activos de bricks (para cleanup) */
  private activeBricks = new Map<string, BrickController>();

  /** Estado reactivo del checkout usando Angular Signals */
  readonly state = signal<CheckoutState>({
    sdkLoaded: false,
    loading: false,
    error: null,
    lastPaymentResult: null,
  });

  /** Shortcuts de estado para uso en templates */
  readonly isLoading = signal(false);
  readonly error = signal<BrickError | null>(null);
  readonly lastResult = signal<PaymentResult | null>(null);

  /**
   * Renderiza un Payment Brick en el contenedor especificado.
   *
   * @param config - Configuración del brick
   * @param processPaymentUrl - URL del backend que procesa el pago
   * @returns Promise que resuelve cuando el brick está montado
   *
   * @example
   * ```typescript
   * await this.paymentService.renderPaymentBrick({
   *   type: 'payment',
   *   amount: 1500.00,
   *   containerId: 'payment-brick-container',
   *   customization: {
   *     visual: {
   *       style: { theme: 'default' }
   *     },
   *     paymentMethods: {
   *       maxInstallments: 12
   *     }
   *   }
   * }, 'https://api.myapp.com/payments/process');
   * ```
   */
  async renderPaymentBrick(
    config: BrickConfig,
    processPaymentUrl: string
  ): Promise<void> {
    this.updateState({ loading: true, error: null });

    try {
      const mp = await this.sdkService.load();
      this.updateState({ sdkLoaded: true });

      const bricksBuilder = mp.bricks();

      const settings: Record<string, unknown> = {
        initialization: {
          amount: config.amount,
        },
        customization: config.customization ?? {},
        callbacks: {
          onReady: () => {
            this.ngZone.run(() => {
              this.updateState({ loading: false });
              config.callbacks?.onReady?.();
            });
          },
          onSubmit: async (param: Record<string, unknown>) => {
            return this.ngZone.run(async () => {
              this.updateState({ loading: true });
              try {
                // El Payment Brick envía { selectedPaymentMethod, formData }
                // Extraemos formData que contiene token, payment_method_id, etc.
                const paymentData = (param as { formData?: Record<string, unknown> }).formData ?? param;

                const response = await fetch(processPaymentUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(paymentData),
                });

                if (!response.ok) {
                  throw new Error(`Error HTTP ${response.status}: ${response.statusText}`);
                }

                const result: PaymentResult = await response.json();

                this.updateState({
                  loading: false,
                  lastPaymentResult: result,
                });
                this.lastResult.set(result);

                config.callbacks?.onSubmit?.(paymentData);
              } catch (err) {
                console.log(err, 'asi esta llegando el error')
                const brickError: BrickError = {
                  type: 'PAYMENT_PROCESSING_ERROR',
                  message:
                    err instanceof Error
                      ? err.message
                      : 'Error al procesar el pago',
                  cause: 'submit',
                };
                this.updateState({ loading: false, error: brickError });
                this.error.set(brickError);
                config.callbacks?.onError?.(brickError);
              }
            });
          },
          onError: (error: BrickError) => {
            this.ngZone.run(() => {
              this.updateState({ loading: false, error });
              this.error.set(error);
              config.callbacks?.onError?.(error);
            });
          },
        },
      };

      // Ejecutar creación del brick fuera de Angular para no bloquear CD
      const controller = await this.ngZone.runOutsideAngular(() =>
        bricksBuilder.create(config.type, config.containerId, settings)
      );

      // Guardar referencia para cleanup
      this.activeBricks.set(config.containerId, controller);
    } catch (err) {
      const brickError: BrickError = {
        type: 'SDK_INITIALIZATION_ERROR',
        message:
          err instanceof Error
            ? err.message
            : 'Error al inicializar el SDK de Mercado Pago',
        cause: 'initialization',
      };
      this.updateState({ loading: false, error: brickError });
      this.error.set(brickError);
      throw err;
    }
  }

  /**
   * Renderiza un Wallet Brick (Checkout Pro) en el contenedor especificado.
   *
   * @param containerId - ID del elemento DOM contenedor
   * @param preferenceId - ID de la preferencia creada en backend
   * @param callbacks - Callbacks opcionales
   *
   * @example
   * ```typescript
   * await this.paymentService.renderWalletBrick(
   *   'wallet-container',
   *   'pref-xxxx-xxxx'
   * );
   * ```
   */
  async renderWalletBrick(
    containerId: string,
    preferenceId: string,
    callbacks?: {
      onReady?: () => void;
      onError?: (error: BrickError) => void;
    }
  ): Promise<void> {
    this.updateState({ loading: true, error: null });

    try {
      const mp = await this.sdkService.load();
      this.updateState({ sdkLoaded: true });

      const bricksBuilder = mp.bricks();

      const settings: Record<string, unknown> = {
        initialization: {
          preferenceId,
        },
        callbacks: {
          onReady: () => {
            this.ngZone.run(() => {
              this.updateState({ loading: false });
              callbacks?.onReady?.();
            });
          },
          onError: (error: BrickError) => {
            this.ngZone.run(() => {
              this.updateState({ loading: false, error });
              this.error.set(error);
              callbacks?.onError?.(error);
            });
          },
        },
      };

      const controller = await this.ngZone.runOutsideAngular(() =>
        bricksBuilder.create('wallet', containerId, settings)
      );

      this.activeBricks.set(containerId, controller);
    } catch (err) {
      const brickError: BrickError = {
        type: 'SDK_INITIALIZATION_ERROR',
        message:
          err instanceof Error
            ? err.message
            : 'Error al inicializar Wallet Brick',
        cause: 'wallet_initialization',
      };
      this.updateState({ loading: false, error: brickError });
      this.error.set(brickError);
      throw err;
    }
  }

  /**
   * Destruye un brick montado y libera recursos.
   * @param containerId - ID del contenedor del brick a destruir
   */
  destroyBrick(containerId: string): void {
    const controller = this.activeBricks.get(containerId);
    if (controller) {
      controller.unmount();
      this.activeBricks.delete(containerId);
    }
  }

  /**
   * Destruye todos los bricks activos.
   * Útil en ngOnDestroy del componente host.
   */
  destroyAllBricks(): void {
    this.activeBricks.forEach((controller) => controller.unmount());
    this.activeBricks.clear();
  }

  /**
   * Resetea el estado del servicio.
   * Útil para reiniciar el flujo de pago.
   */
  resetState(): void {
    this.state.set({
      sdkLoaded: this.sdkService.isLoaded(),
      loading: false,
      error: null,
      lastPaymentResult: null,
    });
    this.isLoading.set(false);
    this.error.set(null);
    this.lastResult.set(null);
  }

  /**
   * Actualiza parcialmente el estado del checkout.
   */
  private updateState(partial: Partial<CheckoutState>): void {
    this.state.update((current) => ({ ...current, ...partial }));

    if (partial.loading !== undefined) {
      this.isLoading.set(partial.loading);
    }
  }
}
