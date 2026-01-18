import Stripe from 'stripe';

export async function getUncachableStripeClient() {
  if (!process.env.DATABASE_URL) return null;
  // ... original logic only if DB exists (simplified for now to just mock if no DB)
  // For safety in Mock Mode, return null or dummy.
  return null;
}

export async function getStripePublishableKey() {
  return "pk_test_mock_12345";
}

export async function getStripeSecretKey() {
  return "sk_test_mock_12345";
}

export async function getStripeSync() {
  // Return a mock object satisfying the usage in index.ts and webhookHandlers.ts
  return {
    findOrCreateManagedWebhook: async (url: string, options?: any) => console.log("Mock: findOrCreateManagedWebhook called", url, options),
    syncBackfill: async () => { console.log("Mock: syncBackfill called"); return Promise.resolve(); },
    processWebhook: async () => console.log("Mock: processWebhook called"),
  };
}

