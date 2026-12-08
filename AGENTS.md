# Architecture rules

- Reconcile TV polling results by slide identity and retain unexpired signed media URLs for unchanged storage objects; refreshing private links must not restart playback or unchanged slide timers.- BCC-to-CRM offers are read from the Seznam Profi mailbox over IMAP (src/lib/imap.server.ts, cron /api/public/cron/seznam-inbox, secrets SEZNAM_IMAP_USER/PASSWORD); Seznam cannot call webhooks. Deal creation logic lives in src/lib/inbound-email.server.ts and is shared with the webhook route.
