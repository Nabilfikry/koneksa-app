ALTER TABLE "business_needs" ADD COLUMN "volume" text;--> statement-breakpoint
ALTER TABLE "business_needs" ADD COLUMN "region" text;--> statement-breakpoint
ALTER TABLE "business_needs" ADD COLUMN "budget" text;--> statement-breakpoint
ALTER TABLE "business_needs" ADD COLUMN "deadline" date;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "min_order_qty" integer;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "wholesale_price_idr" integer;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "net_content" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "shelf_life" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "lead_time_days" integer;