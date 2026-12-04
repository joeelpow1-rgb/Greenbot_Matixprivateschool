CREATE TABLE "progress_events" (
	"wallet_id" uuid,
	"event_id" uuid,
	CONSTRAINT "progress_events_pkey" PRIMARY KEY("wallet_id","event_id")
);
--> statement-breakpoint
ALTER TABLE "avatar_wallets" ADD COLUMN "account_id" uuid;--> statement-breakpoint
ALTER TABLE "avatar_wallets" ADD COLUMN "progress" jsonb;--> statement-breakpoint
ALTER TABLE "avatar_wallets" ADD CONSTRAINT "avatar_wallets_account_id_key" UNIQUE("account_id");--> statement-breakpoint
ALTER TABLE "progress_events" ADD CONSTRAINT "progress_events_wallet_id_avatar_wallets_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "avatar_wallets"("id") ON DELETE CASCADE;