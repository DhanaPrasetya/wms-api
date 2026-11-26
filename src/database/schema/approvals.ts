import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  index,
  text,
  jsonb,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './users';

export const approvals = pgTable(
  'approvals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    requested_by: uuid('requested_by')
      .notNull()
      .references(() => users.id),
    reviewer_role: varchar('reviewer_role', { length: 50 }).notNull(),
    approval_type: varchar('approval_type', { length: 50 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    payload: jsonb('payload').$type<object>().notNull(),
    status: varchar('status', { length: 20 }).notNull(),
    reviewed_by: uuid('reviewed_by').references(() => users.id),
    rejection_reason: text('rejection_reason'),
    created_at: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    reviewed_at: timestamp('reviewed_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_approvals_status_type').on(table.status, table.approval_type),
  ],
);

export const approvalsRelations = relations(approvals, ({ one }) => ({
  requestedByUser: one(users, {
    fields: [approvals.requested_by],
    references: [users.id],
    relationName: 'requestedBy',
  }),
  reviewedByUser: one(users, {
    fields: [approvals.reviewed_by],
    references: [users.id],
    relationName: 'reviewedBy',
  }),
}));
