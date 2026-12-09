ALTER TABLE "invoices" ADD COLUMN "is_refunded" boolean NOT NULL;--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "refund_proof" varchar(255);