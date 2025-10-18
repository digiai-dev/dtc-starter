import { Migration } from '@mikro-orm/migrations';

export class Migration20251018095845 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "subscription" ("id" text not null, "customer_id" text not null, "status" text check ("status" in ('active', 'payment_waiting', 'canceled', 'expired', 'on_hold')) not null default 'active', "plan" text not null, "interval" text check ("interval" in ('monthly', 'yearly')) not null, "next_renewal_at" timestamptz not null, "canceled_at" timestamptz null, "configuration" jsonb null, "payment_provider_data" jsonb null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "subscription_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_subscription_deleted_at" ON "subscription" (deleted_at) WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "subscription" cascade;`);
  }

}
