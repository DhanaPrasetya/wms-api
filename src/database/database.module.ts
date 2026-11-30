import { Module, Global, OnModuleDestroy } from '@nestjs/common';
import { closeDatabase, database } from './config/drizzleConnection';
import * as schema from './schema/index';

export const DATABASE = Symbol('DATABASE');
export const DATABASE_SCHEMA = Symbol('DATABASE_SCHEMA');

@Global() // make the module global so that it can be imported in other modules without needing to import it again
@Module({
  providers: [
    { provide: DATABASE, useValue: database },
    { provide: DATABASE_SCHEMA, useValue: schema },
  ],
  exports: [DATABASE, DATABASE_SCHEMA],
})
export class DatabaseModule implements OnModuleDestroy {
  // implements OnModuleDestroy for cleanup
  async onModuleDestroy(): Promise<void> {
    await closeDatabase();
  }
}
