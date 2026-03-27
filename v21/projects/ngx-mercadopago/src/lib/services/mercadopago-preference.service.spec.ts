import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { MercadoPagoPreferenceService } from './mercadopago-preference.service';
import { PreferenceRequest, PreferenceResponse } from '../models';

/**
 * Tests unitarios para MercadoPagoPreferenceService (Vitest).
 *
 * Usa HttpTestingController de Angular para interceptar requests HTTP
 * y verificar que se envían correctamente sin hacer llamadas reales.
 */
describe('MercadoPagoPreferenceService', () => {
  let service: MercadoPagoPreferenceService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MercadoPagoPreferenceService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(MercadoPagoPreferenceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('createPreference', () => {
    it('should send POST request with correct data', () => {
      const backendUrl = 'http://localhost:3000/api/payments/preference';
      const request: PreferenceRequest = {
        title: 'Producto Test',
        description: 'Descripción de test',
        quantity: 2,
        unitPrice: 1500,
        currencyId: 'ARS',
      };

      const mockResponse: PreferenceResponse = {
        preferenceId: 'pref-12345',
        initPoint: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-12345',
        sandboxInitPoint: 'https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-12345',
      };

      service.createPreference(backendUrl, request).subscribe((response) => {
        expect(response.preferenceId).toBe('pref-12345');
        expect(response.initPoint).toBeTruthy();
        expect(response.sandboxInitPoint).toBeTruthy();
      });

      const req = httpMock.expectOne(backendUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(request);
      req.flush(mockResponse);
    });

    it('should handle server error', () => {
      const backendUrl = 'http://localhost:3000/api/payments/preference';
      const request: PreferenceRequest = {
        title: 'Test',
        quantity: 1,
        unitPrice: 100,
      };

      service.createPreference(backendUrl, request).subscribe({
        error: (error) => {
          expect(error.status).toBe(500);
        },
      });

      const req = httpMock.expectOne(backendUrl);
      req.flush(
        { error: 'Server error' },
        { status: 500, statusText: 'Internal Server Error' }
      );
    });

    it('should handle validation error (400)', () => {
      const backendUrl = 'http://localhost:3000/api/payments/preference';
      const request: PreferenceRequest = {
        title: '',
        quantity: 0,
        unitPrice: -1,
      };

      service.createPreference(backendUrl, request).subscribe({
        error: (error) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(backendUrl);
      req.flush(
        { error: 'Campos requeridos: title, quantity, unitPrice' },
        { status: 400, statusText: 'Bad Request' }
      );
    });
  });

  describe('getPaymentStatus', () => {
    it('should send GET request with payment ID', () => {
      const backendUrl = 'http://localhost:3000/api/payments/status';
      const paymentId = '12345';

      service.getPaymentStatus(backendUrl, paymentId).subscribe((response) => {
        expect(response['status']).toBe('approved');
      });

      const req = httpMock.expectOne(`${backendUrl}/${paymentId}`);
      expect(req.request.method).toBe('GET');
      req.flush({
        id: '12345',
        status: 'approved',
        statusDetail: 'accredited',
      });
    });

    it('should handle not found error', () => {
      const backendUrl = 'http://localhost:3000/api/payments/status';

      service.getPaymentStatus(backendUrl, 'invalid').subscribe({
        error: (error) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(`${backendUrl}/invalid`);
      req.flush(
        { error: 'Payment not found' },
        { status: 404, statusText: 'Not Found' }
      );
    });
  });
});
