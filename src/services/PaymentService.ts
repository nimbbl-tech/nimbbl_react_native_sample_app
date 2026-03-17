import { OrderData, SettingsData } from '../types';
import { validateOrderData } from '../utils/validation';
import { NimbblSDK } from 'nimbbl-mobile-react-native-sdk';
import { API_URLS } from '../constants/apiUrls';

// Payment mode mappings (matching iOS implementation exactly)
const PAYMENT_MODE_MAPPING: Record<string, string> = {
  'all payments modes': '',
  'netbanking': 'Netbanking',
  'wallet': 'Wallet',
  'card': 'card',
  'upi': 'UPI'
};

// Bank code mappings (matching iOS implementation exactly)
const BANK_CODE_MAPPING: Record<string, string> = {
  'all banks': '',
  'hdfc bank': 'hdfc',
  'sbi bank': 'sbi',
  'kotak bank': 'kotak'
};

// Wallet code mappings (matching iOS implementation exactly)
const WALLET_CODE_MAPPING: Record<string, string> = {
  'all wallets': '',
  'freecharge': 'freecharge',
  'jio money': 'jio_money',
  'phonepe': 'phonepe'
};

// Payment flow mappings (matching iOS implementation exactly)
const PAYMENT_FLOW_MAPPING: Record<string, string> = {
  'collect + intent': 'phonepe',
  'collect': 'collect',
  'intent': 'intent'
};

// Product ID mappings (matching iOS implementation exactly)
const PRODUCT_ID_MAPPING: Record<string, string> = {
  'your brand name and brand logo': '1',
  'your brand logo': '2',
  'your brand name': '3'
};

export class PaymentService {
  private static instance: PaymentService;
  private nimbblSDK: NimbblSDK;
  private isInitialized: boolean = false;
  private settingsData?: SettingsData;
  private onCheckoutResponse?: (data: any) => void;

  private constructor() {
    this.nimbblSDK = NimbblSDK.getSharedInstance();
  }

  public static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }


  /**
   * Set the unified checkout response callback to be called when payment completes (success or failure)
   */
  public setCheckoutResponseCallback(callback: (data: any) => void): void {
    this.onCheckoutResponse = callback;
  }

  /**
   * Initialize the Nimbbl SDK (matching iOS pattern exactly)
   */
  public async initialize(settingsData?: SettingsData): Promise<void> {
    // Always re-initialize if new settings are provided, even if already initialized
    if (this.isInitialized && !settingsData) return;

    try {
      // Store settings data for later use
      if (settingsData) {
        this.settingsData = settingsData;
        // Force re-initialization when settings change
        this.isInitialized = false;
      }

      // Get environment URL based on settings (matching iOS pattern exactly)
      const envUrl = this.getEnvironmentUrl();
      
      // Initialize with simplified config (matching new SDK format)
      const config = {
        api_base_url: envUrl, // Set environment URL like iOS
      };

      await this.nimbblSDK.initialize(config);
      
      this.isInitialized = true;

    } catch (error) {
      throw error;
    }
  }

  /**
   * Get environment URL based on settings (matching iOS pattern exactly)
   */
  private getEnvironmentUrl(): string {
    if (!this.settingsData) {
      return API_URLS.PROD; // Default to production
    }

    // Use environment-specific URL based on the selected environment
    switch (this.settingsData.environment) {
      case 'QA':
        return this.settingsData.qaUrl || API_URLS.QA;
      case 'Pre-Prod':
        return this.settingsData.preProdUrl || API_URLS.PRE_PROD;
      case 'Prod':
        return this.settingsData.prodUrl || API_URLS.PROD;
      default:
        return API_URLS.PROD;
    }
  }

  /**
   * Setup event listeners for payment events - Using unified checkout_response event
   */

  /**
   * Process payment with validation and error handling (matching iOS pattern exactly)
   */
  public async processPayment(orderData: OrderData, settingsData?: SettingsData): Promise<{ success: boolean; errorMessage?: string }> {
    
    try {
      // Validate order data
      const validation = validateOrderData(orderData);
      if (!validation.isValid) {
        return { success: false, errorMessage: validation.errorMessage };
      }

      // Initialize SDK if not already initialized or if settings changed
      if (!this.isInitialized || settingsData) {
        await this.initialize(settingsData);
      }

      // Build order parameters (sample app will create order via Sonic Shop API)
      const currency = orderData.currency;
      const amount = orderData.amount;
      const productId = this.getProductIdForHeader(orderData.headerCustomisation);
      const orderLineItems = orderData.orderLineItems;
      const checkoutExperience = 'redirect';
      const paymentMode = this.getPaymentModeCode(orderData.paymentCustomisation);
      const subPaymentMode = this.getSubPaymentModeCode(orderData.subPaymentCustomisation);

      // Build user object if user details are enabled (matching iOS pattern exactly)
      let user: Record<string, any> | undefined;
      if (orderData.userDetails) {
        const trimmedName = orderData.firstName?.trim() || '';
        const trimmedNumber = orderData.mobileNumber?.trim() || '';
        const trimmedEmail = orderData.email?.trim() || '';

        // Only add user object if at least one field has data (matching iOS pattern exactly)
        if (trimmedName || trimmedNumber || trimmedEmail) {
          user = {
            email: trimmedEmail,
            name: trimmedName,
            mobile_number: trimmedNumber
          };
        }
      }
      


      // Create order in SAMPLE APP (not in SDK), aligned with Android sample app:
      // POST {sonicshopapi}/create-shop -> returns { token }
      const orderToken = await this.createShopOrder({
        currency,
        amount,
        productId,
        orderLineItems,
        checkoutExperience,
        paymentMode,
        subPaymentMode,
        user,
      });
      
      // Build checkout options matching our SDK's checkout method (matching iOS pattern exactly)
      // Use the same paymentMode that was used for order creation to ensure consistency
      const checkoutOptions = {
        orderToken,
        paymentModeCode: paymentMode, // Use the same paymentMode from order creation
        bankCode: this.getBankCode(orderData.subPaymentCustomisation),
        walletCode: this.getWalletCode(orderData.subPaymentCustomisation),
        paymentFlow: this.getPaymentFlow(orderData.subPaymentCustomisation, paymentMode) // Use paymentMode instead of recalculating
      };
      


            // Process payment using checkout method (matching iOS pattern exactly)
            const checkoutResult = await this.nimbblSDK.checkout(checkoutOptions);

            // The checkout method now returns the raw JSON response directly from native SDK
            // Call the PaymentService callback with the result
            if (this.onCheckoutResponse) {
              this.onCheckoutResponse(checkoutResult);
            } else {
            }
      
      return { 
        success: true // Always return success since the checkout process completed
      };
    } catch (error) {
      return { 
        success: false, 
        errorMessage: error instanceof Error ? error.message : 'An error occurred during payment.' 
      };
    }
  }

  /**
   * Create shop order via Sonic Shop API (sample app responsibility).
   * Mirrors Android sample app: {apiBaseUrl host} -> {sonicshopapi host}/create-shop
   */
  private async createShopOrder(params: {
    currency: string;
    amount: string;
    productId: string;
    orderLineItems: boolean;
    checkoutExperience: string;
    paymentMode: string;
    subPaymentMode: string;
    user?: Record<string, any>;
  }): Promise<string> {
    const baseUrl = this.getEnvironmentUrl();
    const shopOrderUrl = this.resolveShopOrderUrl(baseUrl);
    const requestId = `shoporder_${Date.now()}`;

    // Payload aligned with Android sample app
    const totalAmountInt = parseInt(params.amount, 10) || 0;
    const payload: Record<string, any> = {
      currency: params.currency || 'INR',
      amount: params.amount,
      product_id: params.productId,
      total_amount: totalAmountInt,
      amount_before_tax: totalAmountInt,
      tax: 0,
      additional_charges: 0,
      grand_total_amount: totalAmountInt,
      order_line_items: params.orderLineItems,
      checkout_experience: params.checkoutExperience || 'redirect',
      payment_mode: params.paymentMode || 'All',
      ...(params.subPaymentMode ? { sub_payment_mode: params.subPaymentMode } : {}),
      order_line_item: params.orderLineItems
        ? [
            {
              title: 'Product',
              description: 'Product description',
              quantity: 1,
              rate: totalAmountInt,
              total_amount: totalAmountInt,
              amount_before_tax: totalAmountInt,
              tax: 0,
              image_url: '',
              sku_id: params.productId,
              uom: 'unit',
            },
          ]
        : [],
    };

    // Only send user JSON when we actually have a mobile number;
    // otherwise omit user entirely to avoid backend MISSING_MOBILE_NUMBER errors.
    const mobileFromParams = params.user?.mobile_number?.toString().trim() || '';
    if (mobileFromParams) {
      payload.user = {
        email: params.user?.email ?? '',
        name: params.user?.name ?? '',
        mobile_number: mobileFromParams,
      };
    }

    // Debug logs to diagnose 500s from /create-shop
    console.log(`[NIMBBL][${requestId}] create-shop baseUrl`, baseUrl);
    console.log(`[NIMBBL][${requestId}] create-shop resolvedUrl`, shopOrderUrl);
    console.log(`[NIMBBL][${requestId}] create-shop payload`, payload);

    const response = await fetch(shopOrderUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    console.log(`[NIMBBL][${requestId}] create-shop status`, response.status);
    console.log(`[NIMBBL][${requestId}] create-shop response`, text);
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      // non-json response
    }

    if (!response.ok) {
      const status = response.status;

      // Handle nested Nimbbl error shape:
      // {"error":{"error":{"nimbbl_error_code":"...","nimbbl_consumer_message":"...","nimbbl_merchant_message":"..."}}}
      const nested = json?.error?.error;
      const consumerMessage =
        typeof nested?.nimbbl_consumer_message === 'string'
          ? nested.nimbbl_consumer_message
          : undefined;
      const merchantMessage =
        typeof nested?.nimbbl_merchant_message === 'string'
          ? nested.nimbbl_merchant_message
          : undefined;
      const topLevelMessage =
        typeof json?.message === 'string' ? json.message : undefined;

      const fallback =
        typeof text === 'string' && text.trim().length > 0
          ? text
          : `HTTP ${status}`;

      const errorMessage =
        consumerMessage || merchantMessage || topLevelMessage || fallback;

      throw new Error(`Unable to create order (status ${status}): ${errorMessage}`);
    }

    const token = json?.token;
    if (typeof token !== 'string' || !token) {
      throw new Error('Unable to create order: token missing in response');
    }
    return token;
  }

  private resolveShopOrderUrl(apiBaseUrl: string): string {
    try {
      const normalized = apiBaseUrl.trim().replace(/\/+$/, '');
      // Simple URL parsing that works in React Native (no URL.protocol)
      const match = normalized.match(/^(https?):\/\/([^/]+)(?:\/.*)?$/);
      if (!match) {
        throw new Error(`Invalid base URL: ${apiBaseUrl}`);
      }
      const protocol = match[1] + ':'; // "https" -> "https:"
      const host = match[2]; // e.g. "apipp.nimbbl.tech"

      console.log('[NIMBBL] resolveShopOrderUrl normalized', normalized);
      console.log('[NIMBBL] resolveShopOrderUrl host', host);

      // Mirror Android sample app logic:
      // Prod:    api.nimbbl.tech           -> sonicshopapi.nimbbl.tech
      // QA:      qa1api.qa.nimbbl.tech     -> qa1sonicshopapi.qa.nimbbl.tech
      // PreProd: apipp.nimbbl.tech         -> sonicshopapipp.nimbbl.tech
      if (host === 'apipp.nimbbl.tech') {
        return `${protocol}//sonicshopapipp.nimbbl.tech/create-shop`;
      }

      const shopHost = host.replace('api', 'sonicshopapi');
      return `${protocol}//${shopHost}/create-shop`;
    } catch (e) {
      console.log('[NIMBBL] resolveShopOrderUrl error, falling back to prod shop URL', {
        apiBaseUrl,
        error: e instanceof Error ? e.message : String(e),
      });
      // Fallback to prod
      return 'https://sonicshopapi.nimbbl.tech/create-shop';
    }
  }

  /**
   * Get product ID for header (matching iOS implementation exactly)
   */
  private getProductIdForHeader(headerCustomisation: string): string {
    return PRODUCT_ID_MAPPING[headerCustomisation] || '11'; // Default to Brand Name and Logo
  }

  /**
   * Get payment mode code (matching iOS implementation exactly)
   */
  private getPaymentModeCode(paymentCustomisation: string): string {
    return PAYMENT_MODE_MAPPING[paymentCustomisation.toLowerCase()] || '';
  }

  /**
   * Get sub payment mode code (matching iOS implementation exactly)
   */
  private getSubPaymentModeCode(subPaymentCustomisation: string): string {
    return subPaymentCustomisation || '';
  }

  /**
   * Get bank code (matching iOS implementation exactly)
   */
  private getBankCode(subPaymentCustomisation: string): string {
    return BANK_CODE_MAPPING[subPaymentCustomisation.toLowerCase()] || '';
  }

  /**
   * Get wallet code (matching iOS implementation exactly)
   */
  private getWalletCode(subPaymentCustomisation: string): string {
    return WALLET_CODE_MAPPING[subPaymentCustomisation.toLowerCase()] || '';
  }

  /**
   * Get payment flow (matching iOS implementation exactly)
   */
  private getPaymentFlow(subPaymentCustomisation: string, paymentModeCode: string): string {
    if (paymentModeCode === 'UPI') {
      return PAYMENT_FLOW_MAPPING[subPaymentCustomisation.toLowerCase()] || '';
    }
    return '';
  }

  /**
   * Clean up any payment-related resources
   */
}

// Export singleton instance
export const paymentService = PaymentService.getInstance();
