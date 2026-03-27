import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MpPaymentButtonComponent } from './mp-payment-button.component';
import { MercadoPagoPaymentService } from '../../services/mercadopago-payment.service';

/**
 * Tests del componente MpPaymentButtonComponent (Vitest).
 */
describe('MpPaymentButtonComponent', () => {
  let component: MpPaymentButtonComponent;
  let fixture: ComponentFixture<MpPaymentButtonComponent>;
  let mockPaymentService: {
    renderWalletBrick: ReturnType<typeof vi.fn>;
    destroyBrick: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockPaymentService = {
      renderWalletBrick: vi.fn().mockResolvedValue(undefined),
      destroyBrick: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [MpPaymentButtonComponent],
      providers: [
        { provide: MercadoPagoPaymentService, useValue: mockPaymentService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MpPaymentButtonComponent);
    fixture.componentRef.setInput('preferenceId', 'pref-test-123');
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have unique container ID', () => {
    expect(component.containerId).toMatch(/^mp-wallet-/);
  });

  it('should start loading', () => {
    expect(component.internalLoading()).toBe(true);
  });

  it('should call renderWalletBrick on init', () => {
    fixture.detectChanges();
    expect(mockPaymentService.renderWalletBrick).toHaveBeenCalledWith(
      component.containerId,
      'pref-test-123',
      expect.any(Object)
    );
  });

  it('should render loading spinner initially', () => {
    fixture.detectChanges();
    const spinner = fixture.nativeElement.querySelector('.mp-btn-loading');
    expect(spinner).toBeTruthy();
  });

  it('should have wallet container', () => {
    fixture.detectChanges();
    const container = fixture.nativeElement.querySelector('.mp-wallet-container');
    expect(container).toBeTruthy();
  });
});
