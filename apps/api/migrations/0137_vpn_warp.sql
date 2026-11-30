ALTER TABLE "vpn"."server_state" ADD COLUMN "warp_status_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "vpn"."server_state" ADD COLUMN "warp_state" text;--> statement-breakpoint
ALTER TABLE "vpn"."server_state" ADD COLUMN "warp_handshake_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "vpn"."server_state" ADD COLUMN "warp_exit_ip" text;--> statement-breakpoint
ALTER TABLE "vpn"."server_state" ADD COLUMN "warp_error" text;--> statement-breakpoint
ALTER TABLE "vpn_servers" ADD COLUMN "warp_domains" text[] DEFAULT ARRAY['preply.com']::text[] NOT NULL;