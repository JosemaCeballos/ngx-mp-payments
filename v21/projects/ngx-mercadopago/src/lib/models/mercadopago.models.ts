/**
 * Configuración principal para inicializar Mercado Pago.
 *
 * @remarks
 * - `publicKey`: Se obtiene desde el dashboard de MP (credenciales de producción o test).
 *   NUNCA se debe usar el Access Token en frontend.
 * - `locale`: Código de idioma ISO (es-AR, es-MX, es-CO, pt-BR, en-US).
 * - `advancedFraudPrevention`: Habilita el device fingerprint para prevención de fraude.
 */
export interface MercadoPagoConfig {
  /** Public key de Mercado Pago (visible, seguro para frontend) */
  publicKey: string;

  /** Código de locale para internacionalización del checkout */
  locale?: MercadoPagoLocale;

  /** Habilitar prevención avanzada de fraude (recomendado: true) */
  advancedFraudPrevention?: boolean;
}

/**
 * Locales soportados por Mercado Pago
 */
export type MercadoPagoLocale =
  | 'es-AR'
  | 'es-CL'
  | 'es-CO'
  | 'es-MX'
  | 'es-VE'
  | 'es-UY'
  | 'es-PE'
  | 'pt-BR'
  | 'en-US';

/**
 * Resultado de un pago procesado.
 * Se usa tanto para Checkout Pro como para Bricks.
 */
export interface PaymentResult {
  /** ID del pago en Mercado Pago */
  id: string;

  /** Estado del pago */
  status: PaymentStatus;

  /** Detalle del estado */
  statusDetail: string;

  /** ID de la orden de Mercado Pago (si aplica) */
  externalReference?: string;

  /** Tipo de pago */
  paymentMethodId?: string;

  /** Tipo de medio de pago */
  paymentTypeId?: string;

  /** Datos crudos devueltos por MP */
  raw?: Record<string, unknown>;
}

/**
 * Estados posibles de un pago en Mercado Pago
 */
export type PaymentStatus =
  | 'approved'
  | 'pending'
  | 'authorized'
  | 'in_process'
  | 'in_mediation'
  | 'rejected'
  | 'cancelled'
  | 'refunded'
  | 'charged_back';

/**
 * Configuración para crear una preferencia de pago (se envía al backend).
 */
export interface PreferenceRequest {
  /** Título del item */
  title: string;

  /** Descripción del item */
  description?: string;

  /** Cantidad */
  quantity: number;

  /** Precio unitario */
  unitPrice: number;

  /** Código de moneda ISO 4217 (ARS, BRL, MXN, CLP, COP, PEN, UYU, VEF, USD) */
  currencyId?: string;

  /** Referencia externa para vincular con tu sistema */
  externalReference?: string;

  /** URL de imagen del producto */
  pictureUrl?: string;

  /** Metadatos adicionales */
  metadata?: Record<string, unknown>;
}

/**
 * Respuesta del backend al crear una preferencia
 */
export interface PreferenceResponse {
  /** ID de la preferencia creada */
  preferenceId: string;

  /** URL completa del checkout (para Checkout Pro) */
  initPoint?: string;

  /** URL del sandbox (para testing) */
  sandboxInitPoint?: string;
}

/**
 * Configuración para Checkout Bricks
 */
export interface BrickConfig {
  /** Tipo de brick a renderizar */
  type: BrickType;

  /** Monto total a cobrar */
  amount: number;

  /** Elemento DOM o ID del contenedor donde se montará el brick */
  containerId: string;

  /** Configuración visual del brick */
  customization?: BrickCustomization;

  /** Callbacks de eventos del brick */
  callbacks?: BrickCallbacks;
}

/**
 * Tipos de Bricks disponibles en Mercado Pago
 */
export type BrickType =
  | 'payment'
  | 'cardPayment'
  | 'statusScreen'
  | 'wallet';

/**
 * Tipo helper que permite valores literales conocidos con autocompletado
 * pero acepta cualquier string sin requerir `as const`.
 */
type StringWithSuggestions<T extends string> = T | (string & {});

/**
 * Temas visuales disponibles para Bricks
 */
export type BrickTheme = StringWithSuggestions<'default' | 'dark' | 'flat' | 'bootstrap'>;

/**
 * Filtro de métodos de pago: 'all' para todos, o un arreglo de IDs específicos
 */
export type PaymentMethodFilter = 'all' | (string & {}) | string[];

/**
 * Personalización visual de un Brick
 */
export interface BrickCustomization {
  /** Personalización visual */
  visual?: {
    /** Estilo del brick */
    style?: {
      theme?: BrickTheme;
      customVariables?: Record<string, string>;
    };
    /** Ocultar medios de pago */
    hideFormTitle?: boolean;
    hidePaymentButton?: boolean;
  };

  /** Métodos de pago a mostrar/ocultar */
  paymentMethods?: {
    /** Tarjetas de crédito permitidas */
    creditCard?: PaymentMethodFilter;
    /** Tarjetas de débito permitidas */
    debitCard?: PaymentMethodFilter;
    /** Pagos en efectivo (boleto, OXXO, etc.) */
    ticket?: PaymentMethodFilter;
    /** Transferencia bancaria */
    bankTransfer?: PaymentMethodFilter;
    /** Mercado Pago wallet */
    mercadoPago?: PaymentMethodFilter;
    /** Créditos de onboarding (Mercado Crédito) */
    onboarding_credits?: PaymentMethodFilter;
    /** Compra con dinero en cuenta de Mercado Pago */
    wallet_purchase?: PaymentMethodFilter;
    /** Máximo de cuotas */
    maxInstallments?: number;
    /** Mínimo de cuotas */
    minInstallments?: number;
  };
}

/**
 * Callbacks para eventos de Bricks
 */
export interface BrickCallbacks {
  /** Se ejecuta cuando el pago se procesa correctamente */
  onSubmit?: (formData: Record<string, unknown>) => Promise<void>;

  /** Se ejecuta cuando hay un error */
  onError?: (error: BrickError) => void;

  /** Se ejecuta cuando el brick está listo */
  onReady?: () => void;

  /**
   * Se ejecuta cuando el formulario del brick cambia de validez.
   * Útil para habilitar/deshabilitar botones externos.
   */
  onBinChange?: (bin: string) => void;
}

/**
 * Error devuelto por un Brick
 */
export interface BrickError {
  type: string;
  message: string;
  cause: string;
  stack?: string;
}

/**
 * Estado interno del checkout
 */
export interface CheckoutState {
  /** Si el SDK está cargado y listo */
  sdkLoaded: boolean;

  /** Si se está procesando un pago */
  loading: boolean;

  /** Error actual (null si no hay error) */
  error: BrickError | null;

  /** Resultado del último pago procesado */
  lastPaymentResult: PaymentResult | null;
}

/**
 * Opciones de inicialización para Checkout Pro
 */
export interface CheckoutProOptions {
  /** ID de la preferencia creada en backend */
  preferenceId: string;

  /** Abrir en modal o redirect */
  autoOpen?: boolean;

  /** Tema del botón del wallet brick */
  theme?: {
    elementsColor?: string;
    headerColor?: string;
  };
}
