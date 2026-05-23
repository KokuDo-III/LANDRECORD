CREATE TABLE "migrations"(
  "id" integer primary key autoincrement not null,
  "migration" varchar not null,
  "batch" integer not null
);
CREATE TABLE "users"(
  "id" integer primary key autoincrement not null,
  "name" varchar not null,
  "email" varchar not null,
  "email_verified_at" datetime,
  "password" varchar not null,
  "role" varchar not null default 'citizen',
  "aadhaar" varchar,
  "phone" varchar,
  "zone" varchar,
  "avatar" varchar,
  "remember_token" varchar,
  "created_at" datetime,
  "updated_at" datetime
);
CREATE UNIQUE INDEX "users_email_unique" on "users"("email");
CREATE TABLE "password_reset_tokens"(
  "email" varchar not null,
  "token" varchar not null,
  "created_at" datetime,
  primary key("email")
);
CREATE TABLE "sessions"(
  "id" varchar not null,
  "user_id" integer,
  "ip_address" varchar,
  "user_agent" text,
  "payload" text not null,
  "last_activity" integer not null,
  primary key("id")
);
CREATE INDEX "sessions_user_id_index" on "sessions"("user_id");
CREATE INDEX "sessions_last_activity_index" on "sessions"("last_activity");
CREATE TABLE "properties"(
  "id" integer primary key autoincrement not null,
  "uid" varchar not null,
  "user_id" integer not null,
  "address" varchar not null,
  "city" varchar not null,
  "zone" varchar not null,
  "area_sqft" integer not null,
  "land_use" varchar not null,
  "estimated_value" numeric not null,
  "status" varchar not null,
  "survey_number" varchar not null,
  "latitude" numeric,
  "longitude" numeric,
  "aerial_variant" varchar,
  "created_at" datetime,
  "updated_at" datetime,
  "for_sale" tinyint(1) not null default '0',
  "asking_price" numeric,
  "sale_note" text,
  foreign key("user_id") references "users"("id") on delete cascade
);
CREATE UNIQUE INDEX "properties_uid_unique" on "properties"("uid");
CREATE TABLE "mutations"(
  "id" integer primary key autoincrement not null,
  "property_id" integer not null,
  "from_user_id" integer,
  "to_user_id" integer not null,
  "stage" varchar not null,
  "priority" varchar not null,
  "filed_at" datetime not null,
  "completed_at" datetime,
  "created_at" datetime,
  "updated_at" datetime,
  foreign key("property_id") references "properties"("id") on delete cascade,
  foreign key("from_user_id") references "users"("id") on delete set null,
  foreign key("to_user_id") references "users"("id") on delete cascade
);
CREATE TABLE "disputes"(
  "id" integer primary key autoincrement not null,
  "property_id" integer not null,
  "user_id" integer not null,
  "type" varchar not null,
  "description" text not null,
  "status" varchar not null,
  "filed_at" datetime not null,
  "resolved_at" datetime,
  "created_at" datetime,
  "updated_at" datetime,
  foreign key("property_id") references "properties"("id") on delete cascade,
  foreign key("user_id") references "users"("id") on delete cascade
);
CREATE TABLE "documents"(
  "id" integer primary key autoincrement not null,
  "property_id" integer,
  "mutation_id" integer,
  "name" varchar not null,
  "file_path" varchar not null,
  "size" integer not null,
  "type" varchar not null,
  "status" varchar not null,
  "created_at" datetime,
  "updated_at" datetime,
  foreign key("property_id") references "properties"("id") on delete set null,
  foreign key("mutation_id") references "mutations"("id") on delete set null
);
CREATE TABLE "tax_payments"(
  "id" integer primary key autoincrement not null,
  "property_id" integer not null,
  "user_id" integer not null,
  "amount" numeric not null,
  "fiscal_year" varchar not null,
  "paid_at" datetime,
  "receipt_number" varchar,
  "created_at" datetime,
  "updated_at" datetime,
  foreign key("property_id") references "properties"("id") on delete cascade,
  foreign key("user_id") references "users"("id") on delete cascade
);
CREATE TABLE "auctions"(
  "id" integer primary key autoincrement not null,
  "property_id" integer not null,
  "due_amount" numeric not null,
  "reserve_price" numeric not null,
  "status" varchar not null,
  "scheduled_date" datetime not null,
  "bids_count" integer not null default '0',
  "created_at" datetime,
  "updated_at" datetime,
  foreign key("property_id") references "properties"("id") on delete cascade
);
CREATE TABLE "audit_logs"(
  "id" integer primary key autoincrement not null,
  "user_id" integer,
  "action" varchar not null,
  "details" text not null,
  "ip_address" varchar,
  "created_at" datetime,
  "updated_at" datetime,
  foreign key("user_id") references "users"("id") on delete set null
);
CREATE TABLE "personal_access_tokens"(
  "id" integer primary key autoincrement not null,
  "tokenable_type" varchar not null,
  "tokenable_id" integer not null,
  "name" text not null,
  "token" varchar not null,
  "abilities" text,
  "last_used_at" datetime,
  "expires_at" datetime,
  "created_at" datetime,
  "updated_at" datetime
);
CREATE INDEX "personal_access_tokens_tokenable_type_tokenable_id_index" on "personal_access_tokens"(
  "tokenable_type",
  "tokenable_id"
);
CREATE UNIQUE INDEX "personal_access_tokens_token_unique" on "personal_access_tokens"(
  "token"
);
CREATE INDEX "personal_access_tokens_expires_at_index" on "personal_access_tokens"(
  "expires_at"
);
CREATE TABLE "platform_settings"(
  "id" integer primary key autoincrement not null,
  "key" varchar not null,
  "value" varchar not null default '0',
  "created_at" datetime,
  "updated_at" datetime
);
CREATE UNIQUE INDEX "platform_settings_key_unique" on "platform_settings"(
  "key"
);

INSERT INTO migrations VALUES(1,'0001_01_01_000000_create_users_table',1);
INSERT INTO migrations VALUES(2,'2026_05_15_212801_create_properties_table',1);
INSERT INTO migrations VALUES(3,'2026_05_15_212802_create_mutations_table',1);
INSERT INTO migrations VALUES(4,'2026_05_15_212803_create_disputes_table',1);
INSERT INTO migrations VALUES(5,'2026_05_15_212804_create_documents_table',1);
INSERT INTO migrations VALUES(6,'2026_05_15_212805_create_tax_payments_table',1);
INSERT INTO migrations VALUES(7,'2026_05_15_212806_create_auctions_table',1);
INSERT INTO migrations VALUES(8,'2026_05_15_212807_create_audit_logs_table',1);
INSERT INTO migrations VALUES(9,'2026_05_15_212906_create_personal_access_tokens_table',1);
INSERT INTO migrations VALUES(10,'2026_05_16_000001_create_platform_settings_table',1);
INSERT INTO migrations VALUES(11,'2026_05_16_100000_add_listing_to_properties',1);
