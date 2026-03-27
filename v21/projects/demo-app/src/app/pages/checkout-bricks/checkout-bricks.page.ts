import { Component, inject, signal } from '@angular/core';
import {
  MpCheckoutBrickComponent,
  MercadoPagoPaymentService,
  BrickError,
  PaymentResult,
} from 'ngx-mp-payments';

/**
 * Página demo: Checkout Bricks
 *
 * Muestra cómo integrar el Payment Brick directamente en tu aplicación.
 * El brick renderiza un formulario de pago completo (tarjeta, efectivo, etc.)
 * directamente en tu página, sin redireccionar al usuario.
 */
@Component({
  selector: 'app-checkout-bricks',
  standalone: true,
  imports: [MpCheckoutBrickComponent],
  templateUrl: './checkout-bricks.page.html',
  styleUrls: ['./checkout-bricks.page.scss'],
})
export class CheckoutBricksPage {
  private readonly paymentService = inject(MercadoPagoPaymentService);

  /** Monto del producto demo */
  readonly amount = signal(1500);

  /** URL del backend para procesar pagos */
  readonly processUrl = 'http://localhost:3000/api/payments/process';

  /** Personalización del brick */
  readonly brickCustomization = {
    visual: {
      style: { theme: 'default' },
    },
    paymentMethods: {
      creditCard: 'all',
      debitCard: 'all',
      ticket: 'all',
      maxInstallments: 12,
    },
  };

  /** Estado reactivo */
  readonly paymentResult = signal<PaymentResult | null>(null);
  readonly errorMsg = signal<string | null>(null);

  onPaymentSuccess(result: PaymentResult): void {
    console.log('Pago exitoso:', result);
    this.paymentResult.set(result);
    this.errorMsg.set(null);
    this.paymentService.resetState(); // Limpia el estado del servicio para futuros pagos

  }

  onPaymentError(error: BrickError): void {
    console.error('Error en pago:', error);
    this.errorMsg.set(error.message);
  }

  onBrickReady(): void {
    console.log('Brick listo para interacción');
  }

  onLoadingChange(loading: boolean): void {
    console.log('Loading:', loading);
  }
}
