CREATE TABLE "quest_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"ai" boolean DEFAULT true NOT NULL,
	"off_modules" text[] DEFAULT '{}' NOT NULL,
	"rerolled_on" date
);
--> statement-breakpoint
CREATE TABLE "quests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"template_id" text NOT NULL,
	"kind" text NOT NULL,
	"difficulty" text NOT NULL,
	"target" real NOT NULL,
	"progress" real DEFAULT 0 NOT NULL,
	"xp" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"picked_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "quest_settings" ADD CONSTRAINT "quest_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quests" ADD CONSTRAINT "quests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quests_user_id_kind_template_id_starts_on_index" ON "quests" USING btree ("user_id","kind","template_id","starts_on");--> statement-breakpoint
CREATE INDEX "quests_user_id_status_index" ON "quests" USING btree ("user_id","status");