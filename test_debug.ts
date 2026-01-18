console.log("TSX is working");
import express from "express";
console.log("Express imported");
import { registerRoutes } from "./server/routes";
console.log("Routes imported");
import { setupVite } from "./server/vite";
console.log("Vite setup imported");
import { getStripeSync } from "./server/stripeClient";
console.log("Stripe Client imported");
import { WebhookHandlers } from "./server/webhookHandlers";
const app = express();
(async () => {
    console.log("Starting async test...");
    try {
        // console.log("Testing initStripe...");
        // await getStripeSync(); 
        // const stripeSync = await getStripeSync();
        // await stripeSync.findOrCreateManagedWebhook(...) // This might use DB

        console.log("Testing registerRoutes...");
        console.log("Ref check:", registerRoutes);
        const server = await registerRoutes(app);
        console.log("registerRoutes passed");

        console.log("Testing setupVite...");
        // await setupVite(app, server);
        console.log("setupVite SKIPPED");
        console.log("setupVite SKIPPED");

    } catch (e) {
        console.error("Crash detected:", e);
    }
})();

