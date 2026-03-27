import { TestBed } from '@angular/core/testing';
import { MercadoPagoPaymentService } from './mercadopago-payment.service';
import { MercadoPagoSdkService, MercadoPagoInstance, BricksBuilder, BrickController } from './mercadopago-sdk.service';
import { MERCADOPAGO_CONFIG } from '../config/mercadopago.token';
import { signal } from '@angular/core';

/**
 * Tests unitarios para MercadoPagoPaymentService (Vitest).
 *
 * Se mockea completamente el SDK subyacente para aislar la lógica del servicio.
 */
describe('MercadoPagoPaymentService', () => {
  let service: MercadoPagoPaymentService;
  let mockBrickController: { unmount: ReturnType<typeof vi.fn>; getFormData: ReturnType<typeof vi.fn> };
  let mockBricksBuilder: { create: ReturnType<typeof vi.fn>; isInitialized: ReturnType<typeof vi.fn> };
  let mockMpInstance: MercadoPagoInstance;
  let mockSdkService: {
    load: ReturnType<typeof vi.fn>;
    getInstance: ReturnType<typeof vi.fn>;
    isLoaded: ReturnType<typeof signal>;
  };

  beforeEach(() => {
    mockBrickController = {
      unmount: vi.fn(),
      getFormData: vi.fn().mockResolvedValue({}),
    };

    mockBricksBuilder = {
      create: vi.fn().mockImplementation(
        (_brick: string, _containerId: string, settings: Record<string, unknown>) => {
          const callbacks = settings['callbacks'] as Record<string, () => void>;
          if (callbacks?.['onReady']) {
            setTimeout(() => callbacks['onReady'](), 0);
          }
          return Promise.resolve(mockBrickController);
        }
      ),
      isInitialized: vi.fn().mockReturnValue(true),
    };

    mockMpInstance = {
      bricks: () => mockBricksBuilder as unknown as BricksBuilder,
      checkout: vi.fn(),
    };

    mockSdkService = {
      load: vi.fn().mockResolvedValue(mockMpInstance),
      getInstance: vi.fn().mockReturnValue(null),
      isLoaded: signal(false),
    };

    TestBed.configureTestingModule({
      providers: [
        MercadoPagoPaymentService,
        { provide: MercadoPagoSdkService, useValue: mockSdkService },
        {
          provide: MERCADOPAGO_CONFIG,
          useValue: { publicKey: 'TEST-key' },
        },
      ],
    });

    service = TestBed.inject(MercadoPagoPaymentService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start with correct initial state', () => {
    const state = service.state();
    expect(state.sdkLoaded).toBe(false);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.lastPaymentResult).toBeNull();
  });

  it('should load SDK when rendering payment brick', async () => {
    await service.renderPaymentBrick(
      { type: 'payment', amount: 100, containerId: 'test-container' },
      'http://localhost:3000/api/payments/process'
    );

    expect(mockSdkService.load).toHaveBeenCalled();
  });

  it('should create brick with correct settings', async () => {
    await service.renderPaymentBrick(
      { type: 'payment', amount: 500, containerId: 'test-container' },
      'http://localhost:3000/api/payments/process'
    );

    expect(mockBricksBuilder.create).toHaveBeenCalledWith(
      'payment',
      'test-container',
      expect.objectContaining({
        initialization: { amount: 500 },
      })
    );
  });

  it('should load SDK when rendering wallet brick', async () => {
    await service.renderWalletBrick('wallet-container', 'pref-123');

    expect(mockSdkService.load).toHaveBeenCalled();
    expect(mockBricksBuilder.create).toHaveBeenCalledWith(
      'wallet',
      'wallet-container',
      expect.objectContaining({
        initialization: { preferenceId: 'pref-123' },
      })
    );
  });

  it('should destroy a specific brick', async () => {
    await service.renderPaymentBrick(
      { type: 'payment', amount: 100, containerId: 'destroy-test' },
      'http://localhost:3000/process'
    );

    service.destroyBrick('destroy-test');
    expect(mockBrickController.unmount).toHaveBeenCalled();
  });

  it('should handle destroyBrick with non-existent container gracefully', () => {
    expect(() => service.destroyBrick('non-existent')).not.toThrow();
  });

  it('should destroy all bricks', async () => {
    await service.renderPaymentBrick(
      { type: 'payment', amount: 100, containerId: 'brick-1' },
      'http://localhost:3000/process'
    );
    await service.renderWalletBrick('brick-2', 'pref-456');

    service.destroyAllBricks();
    expect(mockBrickController.unmount).toHaveBeenCalledTimes(2);
  });

  it('should reset state', () => {
    service.resetState();
    const state = service.state();

    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.lastPaymentResult).toBeNull();
    expect(service.isLoading()).toBe(false);
    expect(service.error()).toBeNull();
    expect(service.lastResult()).toBeNull();
  });

  it('should handle SDK load failure', async () => {
    mockSdkService.load.mockRejectedValue(new Error('Network error'));

    await expect(
      service.renderPaymentBrick(
        { type: 'payment', amount: 100, containerId: 'fail-container' },
        'http://localhost:3000/process'
      )
    ).rejects.toThrow();

    expect(service.error()).toBeTruthy();
    expect(service.error()!.type).toBe('SDK_INITIALIZATION_ERROR');
  });

  it('should set sdkLoaded in state after loading', async () => {
    await service.renderPaymentBrick(
      { type: 'payment', amount: 100, containerId: 'state-test' },
      'http://localhost:3000/process'
    );

    expect(service.state().sdkLoaded).toBe(true);
  });
});
