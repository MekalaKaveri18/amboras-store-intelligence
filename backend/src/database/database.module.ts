import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';

export const DB = Symbol('DB');

@Global()
@Module({
  providers: [
    {
      provide: DB,
      useFactory: () => {
        const pool = new Pool({
          connectionString: process.env.DATABASE_URL,
          ssl: false,
          max: 20,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
        });
        pool.on('error', (err) => console.error('PG pool error', err));
        return pool;
      },
    },
  ],
  exports: [DB],
})
export class DatabaseModule {}