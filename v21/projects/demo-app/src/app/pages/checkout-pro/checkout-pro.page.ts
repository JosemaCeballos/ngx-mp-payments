import { Component, inject, OnInit, signal } from '@angular/core';
import {
  MpPaymentButtonComponent,
  MercadoPagoPreferenceService,
  BrickError,
  PreferenceResponse,
} from 'ngx-mp-payments';

/**
 * Página demo: Checkout Pro
 *
 * Muestra cómo integrar Checkout Pro usando el Wallet Brick.
 * Flujo:
 * 1. Se crea una preferencia en el backend
 * 2. Se renderiza el botón de pago con el preferenceId
 * 3. Al hacer clic, el usuario es redirigido al checkout de MP
 * 4. MP devuelve al usuario a la back_url configurada
 */
@Component({
  selector: 'app-checkout-pro',
  standalone: true,
  imports: [MpPaymentButtonComponent],
  templateUrl: './checkout-pro.page.html',
  styleUrls: ['./checkout-pro.page.scss'],
})

export class CheckoutProPage implements OnInit {
  private readonly preferenceService = inject(MercadoPagoPreferenceService);

  readonly preferenceId = signal<string | null>(null);
  readonly loading = signal(false);
  readonly errorMsg = signal<string | null>(null);

  /**
   * Al inicializar, crear la preferencia en el backend.
   */
  ngOnInit(): void {
    this.createPreference();
  }

  private createPreference(): void {
    this.loading.set(true);
    this.errorMsg.set(null);

    this.preferenceService
      .createPreference('http://localhost:3000/api/payments/preference', {
        title: 'Suscripción Premium',
        description: 'Acceso premium por 1 mes',
        quantity: 1,
        unitPrice: 2500.0,
        currencyId: 'ARS',
        externalReference: `order-demo-${Date.now()}`,
      })
      .subscribe({
        next: (response: PreferenceResponse) => {
          console.log('Preferencia creada:', response);
          this.preferenceId.set(response.preferenceId);
          this.loading.set(false);
        },
        error: (err: any) => {
          console.error('Error creando preferencia:', err);
          this.errorMsg.set(
            'No se pudo crear la preferencia. ¿Está corriendo el backend en localhost:3000?'
          );
          this.loading.set(false);
        },
      });
  }

  onButtonReady(): void {
    console.log('Botón de Checkout Pro listo');
  }

  onButtonError(error: BrickError): void {
    console.error('Error en Wallet Brick:', error);
    this.errorMsg.set(error.message);
  }
}
