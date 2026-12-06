ALTER TABLE "music_settings" ADD COLUMN "scrobble_source" text DEFAULT 'lastfm' NOT NULL;--> statement-breakpoint
ALTER TABLE "music_settings" ADD COLUMN "listenbrainz_username" text;