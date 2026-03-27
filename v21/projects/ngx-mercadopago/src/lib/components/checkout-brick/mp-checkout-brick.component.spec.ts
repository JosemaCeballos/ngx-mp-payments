import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MpCheckoutBrickComponent } from './mp-checkout-brick.component';
import { MercadoPagoPaymentService } from '../../services/mercadopago-payment.service';
import { signal } from '@angular/core';

/**
 * Tests del componente MpCheckoutBrickComponent (Vitest).
 */
describe('MpCheckoutBrickComponent', () => {
  let component: MpCheckoutBrickComponent;
  let fixture: ComponentFixture<MpCheckoutBrickComponent>;
  let mockPaymentService: {
    renderPaymentBrick: ReturnType<typeof vi.fn>;
    renderWalletBrick: ReturnType<typeof vi.fn>;
    destroyBrick: ReturnType<typeof vi.fn>;
    destroyAllBricks: ReturnType<typeof vi.fn>;
    resetState: ReturnType<typeof vi.fn>;
    isLoading: ReturnType<typeof signal>;
    error: ReturnType<typeof signal>;
    lastResult: ReturnType<typeof signal>;
  };

  beforeEach(async () => {
    mockPaymentService = {
      renderPaymentBrick: vi.fn().mockResolvedValue(undefined),
      renderWalletBrick: vi.fn().mockResolvedValue(undefined),
      destroyBrick: vi.fn(),
      destroyAllBricks: vi.fn(),
      resetState: vi.fn(),
      isLoading: signal(false),
      error: signal(null),
      lastResult: signal(null),
    };

    await TestBed.configureTestingModule({
      imports: [MpCheckoutBrickComponent],
      providers: [
        { provide: MercadoPagoPaymentService, useValue: mockPaymentService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MpCheckoutBrickComponent);
    fixture.componentRef.setInput('amount', 1000);
    fixture.componentRef.setInput('processPaymentUrl', 'http://localhost:3000/process');
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have a unique container ID', () => {
    expect(component.containerId).toMatch(/^mp-brick-/);
  });

  it('should start in loading state', () => {
    expect(component.internalLoading()).toBe(true);
  });

  it('should render loading indicator initially', () => {
    fixture.detectChanges();
    const loadingEl = fixture.nativeElement.querySelector('.mp-loading');
    expect(loadingEl).toBeTruthy();
  });

  it('should call renderPaymentBrick on init for payment type', () => {
    fixture.detectChanges();
    expect(mockPaymentService.renderPaymentBrick).toHaveBeenCalled();
  });

  it('should call renderWalletBrick for wallet type', () => {
    fixture.componentRef.setInput('type', 'wallet');
    fixture.componentRef.setInput('preferenceId', 'pref-123');
    fixture.detectChanges();
    expect(mockPaymentService.renderWalletBrick).toHaveBeenCalled();
  });

  it('should have brick container element', () => {
    fixture.detectChanges();
    const container = fixture.nativeElement.querySelector('.mp-brick-container');
    expect(container).toBeTruthy();
    expect(container.id).toBe(component.containerId);
  });
});
