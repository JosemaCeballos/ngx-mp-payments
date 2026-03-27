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
import { MercadoPagoPaymentService } from '../../services';

/**
 * Componente standalone de botón de pago con Checkout Pro (Wallet Brick).
 *
 * @remarks
 * Renderiza el botón oficial de Mercado Pago que redirige al usuario
 * al checkout hospedado de MP. Es la opción más simple de integración.
 *
 * Ventajas de Checkout Pro:
 * - No requiere PCI compliance
 * - UX optimizada por Mercado Pago
 * - Soporta todos los medios de pago del país
 * - Split payments, cupones, etc.
 *
 * Requiere crear previamente una preferencia en el backend.
 *
 * @example
 * ```html
 * <mp-payment-button
 *   [preferenceId]="preferenceId()"
 *   (buttonReady)="onReady()"
 *   (buttonError)="onError($event)"
 * />
 * ```
 */
@Component({
  selector: 'mp-payment-button',
  standalone: true,
  template: `
    @if (internalLoading()) {
      <div class="mp-btn-loading" role="status" aria-label="Cargando botón de pago">
        <div class="mp-btn-spinner"></div>
      </div>
    }

    <div
      [id]="containerId"
      class="mp-wallet-container"
      [class.mp-wallet-hidden]="internalLoading()"
    ></div>
  `,
  styles: `
    :host {
      display: inline-block;
    }

    .mp-wallet-container {
      min-height: 48px;
    }

    .mp-wallet-hidden {
      visibility: hidden;
      height: 0;
      overflow: hidden;
    }

    .mp-btn-loading {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0.75rem 1.5rem;
    }

    .mp-btn-spinner {
      width: 24px;
      height: 24px;
      border: 2px solid #e0e0e0;
      border-top: 2px solid #009ee3;
      border-radius: 50%;
      animation: mp-btn-spin 0.8s linear infinite;
    }

    @keyframes mp-btn-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `,
})
export class MpPaymentButtonComponent implements OnInit {
  private readonly paymentService = inject(MercadoPagoPaymentService);
  private readonly destroyRef = inject(DestroyRef);

  // ─── Inputs ─────────────────────────────────────────
  /** ID de la preferencia creada en backend (requerido) */
  readonly preferenceId = input.required<string>();

  // ─── Outputs ────────────────────────────────────────
  /** Emitido cuando el botón está renderizado y listo */
  readonly buttonReady = output<void>();

  /** Emitido cuando ocurre un error */
  readonly buttonError = output<BrickError>();

  /** Emitido cuando cambia el estado de carga */
  readonly loadingChange = output<boolean>();

  // ─── Internal state ─────────────────────────────────
  readonly internalLoading = signal(true);

  readonly containerId = `mp-wallet-${crypto.randomUUID().slice(0, 8)}`;

  ngOnInit(): void {
    this.initWallet();

    this.destroyRef.onDestroy(() => {
      this.paymentService.destroyBrick(this.containerId);
    });
  }

  private async initWallet(): Promise<void> {
    this.internalLoading.set(true);
    this.loadingChange.emit(true);

    try {
      await this.paymentService.renderWalletBrick(
        this.containerId,
        this.preferenceId(),
        {
          onReady: () => {
            this.internalLoading.set(false);
            this.loadingChange.emit(false);
            this.buttonReady.emit();
          },
          onError: (error) => {
            this.internalLoading.set(false);
            this.loadingChange.emit(false);
            this.buttonError.emit(error);
          },
        }
      );
    } catch (err) {
      const brickError: BrickError = {
        type: 'WALLET_INIT_ERROR',
        message:
          err instanceof Error
            ? err.message
            : 'Error al inicializar el botón de pago',
        cause: 'wallet_button_init',
      };
      this.internalLoading.set(false);
      this.loadingChange.emit(false);
      this.buttonError.emit(brickError);
    }
  }
}
