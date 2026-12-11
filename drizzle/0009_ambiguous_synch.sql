ALTER TABLE "invoices" RENAME COLUMN "status" TO "payment_status";--> statement-breakpoint
ALTER TABLE "stock_movements" ALTER COLUMN "from_location_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_movements" ALTER COLUMN "to_location_id" DROP NOT NULL;