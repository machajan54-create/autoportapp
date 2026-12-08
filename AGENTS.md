# Architecture rules

- Reconcile TV polling results by slide identity and retain unexpired signed media URLs for unchanged storage objects; refreshing private links must not restart playback or unchanged slide timers.- BCC-to-CRM offers are read from the Seznam Profi mailbox over IMAP (src/lib/imap.server.ts, cron /api/public/cron/seznam-inbox, secrets SEZNAM_IMAP_USER/PASSWORD); Seznam cannot call webhooks. Deal creation logic lives in src/lib/inbound-email.server.ts and is shared with the webhook route.
- Deal AI summaries are generated server-side in src/lib/deal-summary.server.ts (AI Gateway SDK, openai/gpt-6-astra, streamed) and stored on deals.ai_summary; new deals trigger it from the client after create, inbound mail awaits it.
- Dashboard summary displays reuse stored deals.ai_summary through DealSummary, falling back to factual customer, vehicle and follow-up fields; viewing or filtering the overview must not trigger paid AI generation.
