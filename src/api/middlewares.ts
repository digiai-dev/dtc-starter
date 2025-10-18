import { defineMiddlewares } from "@medusajs/framework/http";

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/chat*",
      // Allow access without publishable key for chat endpoints
      middlewares: [],
    },
  ],
});
