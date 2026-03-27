import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'checkout-bricks',
    loadComponent: () =>
      import('./pages/checkout-bricks/checkout-bricks.page').then(
        (m) => m.CheckoutBricksPage
      ),
  },
  {
    path: 'checkout-pro',
    loadComponent: () =>
      import('./pages/checkout-pro/checkout-pro.page').then(
        (m) => m.CheckoutProPage
      ),
  },
  {
    path: 'payment/success',
    loadComponent: () =>
      import('./pages/payment-result/payment-result.page').then(
        (m) => m.PaymentResultPage
      ),
    data: { status: 'success' },
  },
  {
    path: 'payment/failure',
    loadComponent: () =>
      import('./pages/payment-result/payment-result.page').then(
        (m) => m.PaymentResultPage
      ),
    data: { status: 'failure' },
  },
  {
    path: 'payment/pending',
    loadComponent: () =>
      import('./pages/payment-result/payment-result.page').then(
        (m) => m.PaymentResultPage
      ),
    data: { status: 'pending' },
  },
  { path: '**', redirectTo: '' },
];
