import {
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { BrickError } from '../../models';
import { MercadoPagoSdkService } from '../../services';

/**
 * Componente standalone que renderiza el Status Screen Brick.
 *
 * @remarks
 * Muestra el resultado final de un pago con la UI oficial de Mercado Pago.
 * Se usa después de procesar un pago para mostrar al usuario
 * el estado (aprobado, pendiente, rechazado) con una interfaz consistente.
 *
 * @example
 * ```html
 * <mp-status-screen
 *   [paymentId]="paymentId"
 *   (screenReady)="onReady()"
 *   (screenError)="onError($event)"
 * />
 * ```
 */
@Component({
  selector: 'mp-status-screen',
  standalone: true,
  template: `
    @if (internalLoading()) {
      <div class="mp-status-loading" role="status" aria-label="Cargando estado del pago">
        <div class="mp-status-spinner"></div>
        <span>Cargando resultado...</span>
      </div>
    }

    <div
      [id]="containerId"
      class="mp-status-container"
      [class.mp-status-hidden]="internalLoading()"
    ></div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .mp-status-container {
      width: 100%;
      min-height: 100px;
    }

    .mp-status-hidden {
      visibility: hidden;
      height: 0;
      overflow: hidden;
    }

    .mp-status-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      gap: 1rem;
      color: #666;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .mp-status-spinner {
      width: 40px;
      height: 40px;
      border: 3px solid #e0e0e0;
      border-top: 3px solid #009ee3;
      border-radius: 50%;
      animation: mp-status-spin 0.8s linear infinite;
    }

    @keyframes mp-status-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `,
})
export class MpStatusScreenComponent implements OnInit {
  private readonly sdkService = inject(MercadoPagoSdkService);
  private readonly destroyRef = inject(DestroyRef);

  // ─── Inputs ─────────────────────────────────────────
  /** ID del pago para consultar su estado */
  readonly paymentId = input.required<string>();

  // ─── Outputs ────────────────────────────────────────
  /** Emitido cuando la pantalla de estado está lista */
  readonly screenReady = output<void>();

  /** Emitido cuando ocurre un error */
  readonly screenError = output<BrickError>();

  // ─── Internal state ─────────────────────────────────
  readonly internalLoading = signal(true);

  readonly containerId = `mp-status-${crypto.randomUUID().slice(0, 8)}`;

  private brickController: { unmount: () => void } | null = null;

  ngOnInit(): void {
    this.initStatusScreen();

    this.destroyRef.onDestroy(() => {
      this.brickController?.unmount();
    });
  }

  private async initStatusScreen(): Promise<void> {
    this.internalLoading.set(true);

    try {
      const mp = await this.sdkService.load();
      const bricksBuilder = mp.bricks();

      this.brickController = await bricksBuilder.create(
        'statusScreen',
        this.containerId,
        {
          initialization: {
            paymentId: this.paymentId(),
          },
          callbacks: {
            onReady: () => {
              this.internalLoading.set(false);
              this.screenReady.emit();
            },
            onError: (error: BrickError) => {
              this.internalLoading.set(false);
              this.screenError.emit(error);
            },
          },
        }
      );
    } catch (err) {
      const brickError: BrickError = {
        type: 'STATUS_SCREEN_INIT_ERROR',
        message:
          err instanceof Error
            ? err.message
            : 'Error al inicializar Status Screen',
        cause: 'status_screen_init',
      };
      this.internalLoading.set(false);
      this.screenError.emit(brickError);
    }
  }
}
