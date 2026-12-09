ALTER TABLE "orders" ADD COLUMN "po_number" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_po_number_unique" UNIQUE("po_number");