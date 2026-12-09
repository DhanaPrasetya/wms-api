ALTER TABLE "orders" RENAME COLUMN "po_number" TO "order_number";--> statement-breakpoint
ALTER TABLE "orders" DROP CONSTRAINT "orders_po_number_unique";--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_order_number_unique" UNIQUE("order_number");