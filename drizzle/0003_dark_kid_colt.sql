ALTER TABLE "invoices" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "payment_method" varchar(30) NOT NULL;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "payment_proof" varchar(255);