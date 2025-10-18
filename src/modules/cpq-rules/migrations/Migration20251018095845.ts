import { Migration } from '@mikro-orm/migrations';

export class Migration20251018095845 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "cpq_rule" ("id" text not null, "name" text not null, "description" text null, "action" text check ("action" in ('require', 'exclude', 'set_price', 'apply_discount')) not null, "conditions" jsonb not null, "action_value" text null, "priority" integer not null default 0, "active" boolean not null default true, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cpq_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cpq_rule_deleted_at" ON "cpq_rule" (deleted_at) WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cpq_rule" cascade;`);
  }

}
