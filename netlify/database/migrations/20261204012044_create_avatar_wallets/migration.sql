CREATE TABLE "avatar_wallets" (
	"id" uuid PRIMARY KEY,
	"earned_points" integer NOT NULL,
	"spent_points" integer DEFAULT 0 NOT NULL,
	"owned_items" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"hat" text,
	"shirt" text,
	CONSTRAINT "avatar_wallet_points_valid" CHECK ("spent_points" >= 0 AND "earned_points" >= "spent_points")
);
