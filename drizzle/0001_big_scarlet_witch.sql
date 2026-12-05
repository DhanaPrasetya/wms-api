ALTER TABLE "activity_logs" ALTER COLUMN "ai_agent" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "warehouse_locations" ADD COLUMN "is_po_dock_location" boolean DEFAULT false NOT NULL;