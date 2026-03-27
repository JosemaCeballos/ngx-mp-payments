import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

/**
 * Página de resultado de pago.
 * Se muestra después de que el usuario completa el Checkout Pro
 * y Mercado Pago redirige de vuelta.
 *
 * Los query params incluidos por MP:
 * - collection_id: ID del pago
 * - collection_status: Estado (approved, pending, rejected)
 * - payment_id: ID del pago
 * - status: Estado
 * - external_reference: Tu referencia
 * - payment_type: Tipo de pago
 * - merchant_order_id: ID de la orden
 * - preference_id: ID de la preferencia
 */
@Component({
  selector: 'app-payment-result',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="result-card" [class]="status">
      @switch (status) {
        @case ('success') {
          <h1>✅ Pago Aprobado</h1>
          <p>Tu pago fue procesado exitosamente.</p>
        }
        @case ('failure') {
          <h1>❌ Pago Rechazado</h1>
          <p>El pago no pudo ser procesado. Intenta nuevamente.</p>
        }
        @case ('pending') {
          <h1>⏳ Pago Pendiente</h1>
          <p>Tu pago está siendo procesado. Te notificaremos cuando se confirme.</p>
        }
      }

      <a routerLink="/" class="btn">Volver al inicio</a>
    </div>
  `,
  styles: `
    .result-card {
      text-align: center;
      padding: 3rem 2rem;
      border-radius: 12px;
      margin: 2rem 0;
    }
    .result-card h1 { font-size: 2rem; }
    .success { background: #d4edda; border: 1px solid #28a745; }
    .failure { background: #f8d7da; border: 1px solid #dc3545; }
    .pending { background: #fff3cd; border: 1px solid #ffc107; }
    .btn {
      display: inline-block;
      margin-top: 1.5rem;
      padding: 0.6rem 1.5rem;
      background: #009ee3;
      color: white;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 500;
    }
  `,
})
export class PaymentResultPage {
  private readonly route = inject(ActivatedRoute);
  readonly status: string = this.route.snapshot.data['status'] || 'pending';
}
