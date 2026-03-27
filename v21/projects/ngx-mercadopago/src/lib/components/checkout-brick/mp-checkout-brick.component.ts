import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  BrickCustomization,
  BrickError,
  BrickType,
  PaymentResult,
} from '../../models';
import { MercadoPagoPaymentService } from '../../services';

/**
 * Componente standalone que renderiza un Checkout Brick de Mercado Pago.
 *
 * @remarks
 * Encapsula toda la lógica de renderizado de Bricks, proporcionando:
 * - Inputs declarativos para configuración
 * - Outputs para eventos del ciclo de vida
 * - Manejo automático de cleanup (unmount) al destruirse
 * - Loading state integrado
 *
 * Tipos de Brick soportados:
 * - `payment`: Formulario completo de pago (tarjeta, efectivo, transferencia)
 * - `cardPayment`: Solo tarjeta de crédito/débito
 * - `wallet`: Botón de Checkout Pro (redirige a MP)
 * - `statusScreen`: Pantalla de resultado de pago
 *
 * @example
 * ```html
 * <mp-checkout-brick
 *   type="payment"
 *   [amount]="1500"
 *   processPaymentUrl="https://api.myapp.com/payments/process"
 *   (paymentSuccess)="onSuccess($event)"
 *   (paymentError)="onError($event)"
 *   (brickReady)="onReady()"
 * />
 * ```
 */
@Component({
  selector: 'mp-checkout-brick',
  standalone: true,
  template: `
    @if (internalLoading()) {
      <div class="mp-loading" role="status" aria-label="Cargando checkout">
        <div class="mp-spinner"></div>
        <span>Cargando medio de pago...</span>
      </div>
    }

    <div
      #brickContainer
      [id]="containerId"
      class="mp-brick-container"
      [class.mp-brick-hidden]="internalLoading()"
    ></div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .mp-brick-container {
      width: 100%;
      min-height: 100px;
    }

    .mp-brick-hidden {
      visibility: hidden;
      height: 0;
      overflow: hidden;
    }

    .mp-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      gap: 1rem;
      color: #666;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .mp-spinner {
      width: 40px;
      height: 40px;
      border: 3px solid #e0e0e0;
      border-top: 3px solid #009ee3;
      border-radius: 50%;
      animation: mp-spin 0.8s linear infinite;
    }

    @keyframes mp-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `,
})
export class MpCheckoutBrickComponent implements OnInit {
  private readonly paymentService = inject(MercadoPagoPaymentService);
  private readonly destroyRef = inject(DestroyRef);

  // ─── Inputs ─────────────────────────────────────────
  /** Tipo de brick a renderizar */
  readonly type = input<BrickType>('payment');

  /** Monto total del pago */
  readonly amount = input.required<number>();

  /** URL del backend para procesar pagos (requerido para type=payment|cardPayment) */
  readonly processPaymentUrl = input<string>('');

  /** ID de preferencia (requerido para type=wallet) */
  readonly preferenceId = input<string>('');

  /** Personalización visual del brick */
  readonly customization = input<BrickCustomization | undefined>(undefined);

  // ─── Outputs ────────────────────────────────────────
  /** Emitido cuando el pago se procesa exitosamente */
  readonly paymentSuccess = output<PaymentResult>();

  /** Emitido cuando ocurre un error */
  readonly paymentError = output<BrickError>();

  /** Emitido cuando el brick está listo para interacción */
  readonly brickReady = output<void>();

  /** Emitido cuando cambia el estado de carga */
  readonly loadingChange = output<boolean>();

  // ─── Internal state ─────────────────────────────────
  readonly internalLoading = signal(true);

  /** Referencia al contenedor DOM */
  readonly brickContainerRef = viewChild<ElementRef<HTMLDivElement>>('brickContainer');

  /** ID único del contenedor para evitar colisiones en multi-brick */
  readonly containerId = `mp-brick-${crypto.randomUUID().slice(0, 8)}`;

  ngOnInit(): void {
    this.initBrick();

    // Cleanup automático cuando se destruye el componente
    this.destroyRef.onDestroy(() => {
      this.paymentService.destroyBrick(this.containerId);
    });
  }

  /**
   * Inicializa el brick según su tipo.
   */
  private async initBrick(): Promise<void> {
    this.internalLoading.set(true);
    this.loadingChange.emit(true);

    try {
      const brickType = this.type();

      if (brickType === 'wallet') {
        await this.initWalletBrick();
      } else {
        await this.initPaymentBrick();
      }
    } catch (err) {
      const brickError: BrickError = {
        type: 'COMPONENT_INIT_ERROR',
        message:
          err instanceof Error ? err.message : 'Error al inicializar el brick',
        cause: 'component_init',
      };
      this.paymentError.emit(brickError);
      this.internalLoading.set(false);
      this.loadingChange.emit(false);
    }
  }

  private async initPaymentBrick(): Promise<void> {
    const paymentUrl = this.processPaymentUrl();

    if (!paymentUrl) {
      throw new Error(
        'mp-checkout-brick: processPaymentUrl es requerido para bricks de tipo payment/cardPayment.'
      );
    }

    await this.paymentService.renderPaymentBrick(
      {
        type: this.type(),
        amount: this.amount(),
        containerId: this.containerId,
        customization: this.customization(),
        callbacks: {
          onReady: () => {
            this.internalLoading.set(false);
            this.loadingChange.emit(false);
            this.brickReady.emit();
          },
          onSubmit: async () => {
            const result = this.paymentService.lastResult();
            if (result) {
              this.paymentSuccess.emit(result);
            }
          },
          onError: (error) => {
            this.internalLoading.set(false);
            this.loadingChange.emit(false);
            this.paymentError.emit(error);
          },
        },
      },
      paymentUrl
    );
  }

  private async initWalletBrick(): Promise<void> {
    const prefId = this.preferenceId();

    if (!prefId) {
      throw new Error(
        'mp-checkout-brick: preferenceId es requerido para bricks de tipo wallet.'
      );
    }

    await this.paymentService.renderWalletBrick(
      this.containerId,
      prefId,
      {
        onReady: () => {
          this.internalLoading.set(false);
          this.loadingChange.emit(false);
          this.brickReady.emit();
        },
        onError: (error) => {
          this.internalLoading.set(false);
          this.loadingChange.emit(false);
          this.paymentError.emit(error);
        },
      }
    );
  }
}
