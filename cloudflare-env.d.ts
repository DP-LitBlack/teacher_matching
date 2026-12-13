declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    BANDWISE_REVIEWER_EMAIL?: string;
    STRIPE_SECRET_KEY?: string;
    STRIPE_WEBHOOK_SECRET?: string;
    BANDWISE_ORIGIN?: string;
  }
}
