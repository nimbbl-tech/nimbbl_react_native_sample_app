# Simple Nimbbl SDK Integration Guide

**🎉 First Release - Production Ready!**

## Quick Start for Merchants

This guide shows you how to integrate the **Nimbbl React Native SDK v1.3.0** - our first production release.

### 1. Install the SDK
```bash
npm install nimbbl-mobile-react-native-sdk
```

### 2. Initialize the SDK
```typescript
import { NimbblSDK } from 'nimbbl-mobile-react-native-sdk';

const nimbblSDK = NimbblSDK.getSharedInstance();

// Initialize with default configuration (production environment)
await nimbblSDK.initialize();
```

### 3. Start Payment
```typescript
// Start checkout with all optional parameters
const checkoutResult = await nimbblSDK.checkout({
  orderToken: 'YOUR_ORDER_TOKEN', // Required: Get this from your backend
  paymentModeCode: 'UPI', // Optional: 'UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI', 'CASH' or '' for all
  bankCode: 'HDFC', // Optional: Bank code for specific bank or '' for all banks
  walletCode: 'PAYTM', // Optional: Wallet code for specific wallet or '' for all wallets
  paymentFlow: 'redirect' // Optional: 'redirect', 'phonepe', 'collect', 'intent' or '' for default
});

// `checkout()` resolves with the native SDK response payload
console.log('Payment result:', checkoutResult);
```

## Complete Example Component

```typescript
import React, { useEffect } from 'react';
import { View, Button, Alert } from 'react-native';
import { NimbblSDK } from 'nimbbl-mobile-react-native-sdk';

const PaymentComponent = () => {
  useEffect(() => {
    initializeSDK();
  }, []);

  const initializeSDK = async () => {
    const nimbblSDK = NimbblSDK.getSharedInstance();
    // Initialize with default configuration (production environment)
    await nimbblSDK.initialize();
  };

  const handlePayment = async () => {
    try {
      const nimbblSDK = NimbblSDK.getSharedInstance();
      
      // Start checkout with all optional parameters
      const result = await nimbblSDK.checkout({
        orderToken: 'YOUR_ORDER_TOKEN', // Required: Get this from your backend
        paymentModeCode: 'UPI', // Optional: 'UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI', 'CASH' or '' for all
        bankCode: 'HDFC', // Optional: Bank code for specific bank or '' for all banks
        walletCode: 'PAYTM', // Optional: Wallet code for specific wallet or '' for all wallets
        paymentFlow: 'redirect' // Optional: 'redirect', 'phonepe', 'collect', 'intent' or '' for default
      });

      if (result?.status === 'success') {
        Alert.alert('Success', 'Payment completed successfully!');
      } else {
        Alert.alert('Result', JSON.stringify(result));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to start payment');
    }
  };

  return (
    <View>
      <Button title="Pay ₹100" onPress={handlePayment} />
    </View>
  );
};

export default PaymentComponent;
```

## That's It! 🎉

Your integration is complete. The SDK handles all the complex payment flow, and you just need to:
1. Initialize the SDK (with default production configuration)
2. Start checkout with your order token
3. Handle the results from the returned payload

## Key Features (v1.3.0)

- ✅ **Simplified Integration**: No credentials required, production-ready defaults
- ✅ **Unified Event Handling**: Single listener for all payment responses
- ✅ **Cross-Platform**: Works identically on iOS and Android
- ✅ **Production Ready**: Enhanced stability and performance
- ✅ **Latest Native SDKs**: iOS 2.0.7, Android 4.0.4
- ✅ **Fixed Android Issues**: Resolved white screen issue on Android
- ✅ **Clean Codebase**: Production-ready with no debug logs or test code

The SDK will automatically:
- Open the payment webview
- Handle all payment methods (cards, UPI, netbanking, wallets)
- Process the payment securely
- Send unified response events back to your app
- Handle errors and edge cases gracefully
- **NEW**: Provide consistent response format on both iOS and Android
- **NEW**: Handle Android white screen issues automatically

## Need Help?

- 📖 **Full Documentation**: Check the SDK's README.md for detailed API reference
- 🔧 **Setup Guide**: See the SDK's SETUP.md for development and configuration options
- 📱 **Sample App**: This repository includes a complete working example
- 🆘 **Support**: Contact support@nimbbl.biz for assistance
