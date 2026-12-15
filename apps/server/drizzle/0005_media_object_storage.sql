ALTER TABLE "media_files" ALTER COLUMN "data" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "media_files" ADD COLUMN "storage_key" text;--> statement-breakpoint
ALTER TABLE "media_files" ADD CONSTRAINT "media_files_one_location" CHECK (num_nonnulls("media_files"."storage_key", "media_files"."data") = 1);