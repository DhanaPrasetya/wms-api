CREATE TABLE "order_item_allocations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ordered_item_id" uuid NOT NULL,
	"inventory_stock_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "ordered_item_id_inventory_stock_id_unique" UNIQUE("ordered_item_id","inventory_stock_id")
);
--> statement-breakpoint
ALTER TABLE "order_item_allocations" ADD CONSTRAINT "order_item_allocations_ordered_item_id_ordered_items_id_fk" FOREIGN KEY ("ordered_item_id") REFERENCES "public"."ordered_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_item_allocations" ADD CONSTRAINT "order_item_allocations_inventory_stock_id_inventory_stocks_id_fk" FOREIGN KEY ("inventory_stock_id") REFERENCES "public"."inventory_stocks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_ordered_item_id" ON "order_item_allocations" USING btree ("ordered_item_id");--> statement-breakpoint
CREATE INDEX "idx_inventory_stock_id" ON "order_item_allocations" USING btree ("inventory_stock_id");