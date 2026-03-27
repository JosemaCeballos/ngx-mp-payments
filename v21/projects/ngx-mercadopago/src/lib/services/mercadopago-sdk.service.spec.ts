import { TestBed } from '@angular/core/testing';
import { MercadoPagoSdkService } from './mercadopago-sdk.service';
import { MERCADOPAGO_CONFIG } from '../config/mercadopago.token';
import { DOCUMENT } from '@angular/common';

/**
 * Tests unitarios para MercadoPagoSdkService (Vitest).
 *
 * Estrategia de mock:
 * - Se mockea el Document para simular la carga del script del SDK
 * - Se mockea window.MercadoPago para simular la instancia del SDK
 * - No se hace ninguna llamada real a la red
 */
describe('MercadoPagoSdkService', () => {
  let service: MercadoPagoSdkService;
  let mockDocument: Partial<Document>;
  let mockScript: Partial<HTMLScriptElement> & { onload: ((ev: Event) => void) | null; onerror: ((ev: Event) => void) | null };
  let appendChildSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockScript = {
      src: '',
      async: false,
      defer: false,
      onload: null,
      onerror: null,
    };

    appendChildSpy = vi.fn((el: HTMLScriptElement) => {
      mockScript = el as unknown as typeof mockScript;
      return el;
    });

    const createElementSpy = vi.fn().mockReturnValue(mockScript);
    const querySelectorSpy = vi.fn().mockReturnValue(null);

    mockDocument = {
      createElement: createElementSpy as unknown as Document['createElement'],
      querySelector: querySelectorSpy as unknown as Document['querySelector'],
      head: { appendChild: appendChildSpy } as unknown as HTMLHeadElement,
      defaultView: {
        MercadoPago: class MockMercadoPago {
          bricks() {
            return {
              create: vi.fn(),
              isInitialized: () => true,
            };
          }
          checkout() {}
        },
      } as unknown as Window & typeof globalThis,
    };

    TestBed.configureTestingModule({
      providers: [
        MercadoPagoSdkService,
        {
          provide: MERCADOPAGO_CONFIG,
          useValue: {
            publicKey: 'TEST-fake-public-key-12345',
            locale: 'es-AR',
            advancedFraudPrevention: true,
          },
        },
        { provide: DOCUMENT, useValue: mockDocument },
      ],
    });

    service = TestBed.inject(MercadoPagoSdkService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start with isLoaded = false', () => {
    expect(service.isLoaded()).toBe(false);
  });

  it('should start with no load error', () => {
    expect(service.loadError()).toBeNull();
  });

  it('should reject if publicKey is empty', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        MercadoPagoSdkService,
        {
          provide: MERCADOPAGO_CONFIG,
          useValue: { publicKey: '' },
        },
        { provide: DOCUMENT, useValue: mockDocument },
      ],
    });

    const emptyKeyService = TestBed.inject(MercadoPagoSdkService);

    await expect(emptyKeyService.load()).rejects.toThrow(/publicKey es requerida/);
  });

  it('should create script element on load', async () => {
    const loadPromise = service.load();

    if (mockScript.onload) {
      mockScript.onload(new Event('load'));
    }

    const instance = await loadPromise;
    expect(instance).toBeTruthy();
    expect(mockDocument.createElement).toHaveBeenCalledWith('script');
  });

  it('should set isLoaded to true after successful load', async () => {
    const loadPromise = service.load();

    if (mockScript.onload) {
      mockScript.onload(new Event('load'));
    }

    await loadPromise;
    expect(service.isLoaded()).toBe(true);
  });

  it('should return same promise on multiple load calls', () => {
    const promise1 = service.load();
    const promise2 = service.load();
    expect(promise1).toBe(promise2);
  });

  it('should return cached instance on subsequent load calls', async () => {
    const loadPromise = service.load();

    if (mockScript.onload) {
      mockScript.onload(new Event('load'));
    }

    const instance1 = await loadPromise;
    const instance2 = await service.load();
    expect(instance1).toBe(instance2);
  });

  it('should handle script load error', async () => {
    const loadPromise = service.load();

    if (mockScript.onerror) {
      mockScript.onerror(new Event('error'));
    }

    await expect(loadPromise).rejects.toThrow(/No se pudo cargar/);
    expect(service.loadError()).toContain('No se pudo cargar');
  });

  it('should return null from getInstance before load', () => {
    expect(service.getInstance()).toBeNull();
  });

  it('should return instance from getInstance after load', async () => {
    const loadPromise = service.load();

    if (mockScript.onload) {
      mockScript.onload(new Event('load'));
    }

    await loadPromise;
    expect(service.getInstance()).toBeTruthy();
  });
});
