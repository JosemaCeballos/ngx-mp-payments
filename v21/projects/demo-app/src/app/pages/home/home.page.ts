import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <h1>Demo: ngx-mp-payments</h1>
    <p>Librería Angular para integración con Mercado Pago.</p>

    <div class="cards">
      <div class="card">
        <h2>🧱 Checkout Bricks</h2>
        <p>
          Formulario de pago embebido con soporte para tarjeta,
          efectivo y transferencia. Máximo control visual.
        </p>
        <a routerLink="/checkout-bricks" class="btn">Probar Bricks →</a>
      </div>

      <div class="card">
        <h2>🛒 Checkout Pro</h2>
        <p>
          Botón que redirige al checkout hospedado de Mercado Pago.
          La opción más simple y segura.
        </p>
        <a routerLink="/checkout-pro" class="btn">Probar Checkout Pro →</a>
      </div>
    </div>

    <section class="info">
      <h3>Antes de probar</h3>
      <ol>
        <li>Configurar tu <strong>Public Key</strong> en <code>app.config.ts</code></li>
        <li>Configurar tu <strong>Access Token</strong> en el backend (<code>examples/backend/.env</code>)</li>
        <li>Iniciar el backend: <code>cd examples/backend && npm start</code></li>
        <li>Iniciar la demo: <code>ng serve demo-app</code></li>
      </ol>
    </section>
  `,
  styles: `
    h1 { margin-bottom: 0.5rem; }
    .cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
      margin: 2rem 0;
    }
    .card {
      border: 1px solid #e0e0e0;
      border-radius: 12px;
      padding: 1.5rem;
      transition: box-shadow 0.2s;
    }
    .card:hover {
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }
    .card h2 { margin-top: 0; }
    .btn {
      display: inline-block;
      padding: 0.6rem 1.2rem;
      background: #009ee3;
      color: white;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 500;
      margin-top: 0.5rem;
    }
    .btn:hover { background: #007bb5; }
    .info {
      margin-top: 2rem;
      padding: 1.5rem;
      background: #f5f5f5;
      border-radius: 8px;
    }
    .info code {
      background: #e0e0e0;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      font-size: 0.9em;
    }
  `,
})
export class HomePage {}
