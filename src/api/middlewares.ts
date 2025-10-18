import { defineMiddlewares } from "@medusajs/framework/http";

export default defineMiddlewares({
  routes: [
    // Chat endpoint now requires publishable API key like other store endpoints
    // The middleware bypass has been removed to enable standard authentication
  ],
});
