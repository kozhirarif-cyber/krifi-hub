import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('en', 'ckb', 'ar');
  CREATE TYPE "public"."enum_products_uses" AS ENUM('cafe', 'home', 'office', 'vending');
  CREATE TYPE "public"."enum_products_brand" AS ENUM('krifi', 'foggy-mug');
  CREATE TYPE "public"."enum_products_category" AS ENUM('bar', 'capsules', 'drinks');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('new', 'confirmed', 'out-for-delivery', 'delivered', 'cancelled');
  CREATE TYPE "public"."enum_orders_city" AS ENUM('erbil', 'sulaymaniyah');
  CREATE TYPE "public"."enum_trade_leads_business_type" AS ENUM('cafe', 'restaurant', 'hotel', 'office', 'wholesaler', 'other');
  CREATE TYPE "public"."enum_trade_leads_machine" AS ENUM('own', 'supplier', 'none');
  CREATE TYPE "public"."enum_trade_leads_assigned_to" AS ENUM('erbil-rep', 'sulaymaniyah-rep', 'owner');
  CREATE TYPE "public"."enum_trade_leads_stage" AS ENUM('new', 'contacted', 'tasting-booked', 'proposal', 'won', 'lost');
  CREATE TYPE "public"."enum_delivery_zones_city" AS ENUM('erbil', 'sulaymaniyah');
  CREATE TYPE "public"."enum_users_role" AS ENUM('owner', 'rep', 'orderDesk', 'editor');
  CREATE TYPE "public"."enum_users_city" AS ENUM('erbil', 'sulaymaniyah');
  CREATE TABLE "products_uses" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum_products_uses",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "products" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar NOT NULL,
    "brand" "enum_products_brand" DEFAULT 'krifi' NOT NULL,
    "category" "enum_products_category" NOT NULL,
    "code" varchar,
    "net_weight_grams" numeric NOT NULL,
    "retail_price" numeric NOT NULL,
    "sensory_aroma" numeric,
    "sensory_body" numeric,
    "sensory_acidity" numeric,
    "sensory_sweetness" numeric,
    "accent" varchar,
    "photo_id" integer,
    "image_path" varchar,
    "in_stock" boolean DEFAULT true,
    "featured" boolean DEFAULT false,
    "sort_order" numeric DEFAULT 100,
    "trade_prices_horeca_c" numeric,
    "trade_prices_horeca_b" numeric,
    "trade_prices_horeca_a" numeric,
    "trade_prices_wholesale" numeric,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "products_locales" (
    "name" varchar NOT NULL,
    "pack" varchar NOT NULL,
    "tagline" varchar,
    "description" varchar,
    "best_for" varchar,
    "composition" varchar,
    "story" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "orders_items" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "product_id" integer,
    "name" varchar NOT NULL,
    "pack" varchar,
    "unit_price" numeric NOT NULL,
    "quantity" numeric NOT NULL,
    "line_total" numeric NOT NULL
  );

  CREATE TABLE "orders" (
    "id" serial PRIMARY KEY NOT NULL,
    "ref" varchar NOT NULL,
    "status" "enum_orders_status" DEFAULT 'new' NOT NULL,
    "customer_name" varchar NOT NULL,
    "phone" varchar NOT NULL,
    "city" "enum_orders_city" NOT NULL,
    "area" varchar NOT NULL,
    "address" varchar NOT NULL,
    "notes" varchar,
    "subtotal" numeric NOT NULL,
    "delivery_fee" numeric NOT NULL,
    "total" numeric NOT NULL,
    "payment_method" varchar DEFAULT 'cash-on-delivery',
    "locale" varchar,
    "staff_notes" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "trade_leads" (
    "id" serial PRIMARY KEY NOT NULL,
    "business_name" varchar NOT NULL,
    "business_type" "enum_trade_leads_business_type" NOT NULL,
    "city" varchar NOT NULL,
    "area" varchar,
    "contact_name" varchar NOT NULL,
    "phone" varchar NOT NULL,
    "email" varchar,
    "current_coffee" varchar,
    "kg_per_month" numeric,
    "machine" "enum_trade_leads_machine",
    "wants_tasting" boolean DEFAULT true,
    "preferred_time" varchar,
    "message" varchar,
    "assigned_to" "enum_trade_leads_assigned_to" NOT NULL,
    "stage" "enum_trade_leads_stage" DEFAULT 'new' NOT NULL,
    "source" varchar,
    "locale" varchar,
    "rep_notes" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "delivery_zones" (
    "id" serial PRIMARY KEY NOT NULL,
    "city" "enum_delivery_zones_city" NOT NULL,
    "fee" numeric NOT NULL,
    "active" boolean DEFAULT true,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "delivery_zones_locales" (
    "label" varchar NOT NULL,
    "days" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "media" (
    "id" serial PRIMARY KEY NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "url" varchar,
    "thumbnail_u_r_l" varchar,
    "filename" varchar,
    "mime_type" varchar,
    "filesize" numeric,
    "width" numeric,
    "height" numeric,
    "focal_x" numeric,
    "focal_y" numeric,
    "sizes_card_url" varchar,
    "sizes_card_width" numeric,
    "sizes_card_height" numeric,
    "sizes_card_mime_type" varchar,
    "sizes_card_filesize" numeric,
    "sizes_card_filename" varchar,
    "sizes_hero_url" varchar,
    "sizes_hero_width" numeric,
    "sizes_hero_height" numeric,
    "sizes_hero_mime_type" varchar,
    "sizes_hero_filesize" numeric,
    "sizes_hero_filename" varchar
  );

  CREATE TABLE "media_locales" (
    "alt" varchar NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "users_sessions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "created_at" timestamp(3) with time zone,
    "expires_at" timestamp(3) with time zone NOT NULL
  );

  CREATE TABLE "users" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "role" "enum_users_role" DEFAULT 'editor' NOT NULL,
    "city" "enum_users_city",
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "email" varchar NOT NULL,
    "reset_password_token" varchar,
    "reset_password_expiration" timestamp(3) with time zone,
    "salt" varchar,
    "hash" varchar,
    "reset_password_requested_at" timestamp(3) with time zone,
    "login_attempts" numeric DEFAULT 0,
    "lock_until" timestamp(3) with time zone
  );

  CREATE TABLE "payload_kv" (
    "id" serial PRIMARY KEY NOT NULL,
    "key" varchar NOT NULL,
    "data" jsonb NOT NULL
  );

  CREATE TABLE "payload_locked_documents" (
    "id" serial PRIMARY KEY NOT NULL,
    "global_slug" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "payload_locked_documents_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "products_id" integer,
    "orders_id" integer,
    "trade_leads_id" integer,
    "delivery_zones_id" integer,
    "media_id" integer,
    "users_id" integer
  );

  CREATE TABLE "payload_preferences" (
    "id" serial PRIMARY KEY NOT NULL,
    "key" varchar,
    "value" jsonb,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "payload_preferences_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "users_id" integer
  );

  CREATE TABLE "payload_migrations" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "batch" numeric,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "site_settings" (
    "id" serial PRIMARY KEY NOT NULL,
    "erbil_phone" varchar,
    "erbil_whatsapp" varchar,
    "erbil_map_url" varchar,
    "sulaymaniyah_phone" varchar,
    "sulaymaniyah_whatsapp" varchar,
    "sulaymaniyah_map_url" varchar,
    "email" varchar,
    "instagram" varchar,
    "contacts_confirmed" boolean DEFAULT false,
    "updated_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone
  );

  CREATE TABLE "site_settings_locales" (
    "erbil_address" varchar,
    "erbil_hours" varchar,
    "sulaymaniyah_address" varchar,
    "sulaymaniyah_hours" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  ALTER TABLE "products_uses" ADD CONSTRAINT "products_uses_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_locales" ADD CONSTRAINT "products_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "delivery_zones_locales" ADD CONSTRAINT "delivery_zones_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."delivery_zones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_trade_leads_fk" FOREIGN KEY ("trade_leads_id") REFERENCES "public"."trade_leads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_delivery_zones_fk" FOREIGN KEY ("delivery_zones_id") REFERENCES "public"."delivery_zones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_locales" ADD CONSTRAINT "site_settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_uses_order_idx" ON "products_uses" USING btree ("order");
  CREATE INDEX "products_uses_parent_idx" ON "products_uses" USING btree ("parent_id");
  CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");
  CREATE INDEX "products_photo_idx" ON "products" USING btree ("photo_id");
  CREATE INDEX "products_updated_at_idx" ON "products" USING btree ("updated_at");
  CREATE INDEX "products_created_at_idx" ON "products" USING btree ("created_at");
  CREATE UNIQUE INDEX "products_locales_locale_parent_id_unique" ON "products_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "products_locales_parent_id_idx" ON "products_locales" USING btree ("_parent_id");
  CREATE INDEX "orders_items_order_idx" ON "orders_items" USING btree ("_order");
  CREATE INDEX "orders_items_parent_id_idx" ON "orders_items" USING btree ("_parent_id");
  CREATE INDEX "orders_items_product_idx" ON "orders_items" USING btree ("product_id");
  CREATE UNIQUE INDEX "orders_ref_idx" ON "orders" USING btree ("ref");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "trade_leads_city_idx" ON "trade_leads" USING btree ("city");
  CREATE INDEX "trade_leads_updated_at_idx" ON "trade_leads" USING btree ("updated_at");
  CREATE INDEX "trade_leads_created_at_idx" ON "trade_leads" USING btree ("created_at");
  CREATE UNIQUE INDEX "delivery_zones_city_idx" ON "delivery_zones" USING btree ("city");
  CREATE INDEX "delivery_zones_updated_at_idx" ON "delivery_zones" USING btree ("updated_at");
  CREATE INDEX "delivery_zones_created_at_idx" ON "delivery_zones" USING btree ("created_at");
  CREATE UNIQUE INDEX "delivery_zones_locales_locale_parent_id_unique" ON "delivery_zones_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "delivery_zones_locales_parent_id_idx" ON "delivery_zones_locales" USING btree ("_parent_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_products_id_idx" ON "payload_locked_documents_rels" USING btree ("products_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_trade_leads_id_idx" ON "payload_locked_documents_rels" USING btree ("trade_leads_id");
  CREATE INDEX "payload_locked_documents_rels_delivery_zones_id_idx" ON "payload_locked_documents_rels" USING btree ("delivery_zones_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE UNIQUE INDEX "site_settings_locales_locale_parent_id_unique" ON "site_settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_locales_parent_id_idx" ON "site_settings_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "products_uses" CASCADE;
  DROP TABLE "products" CASCADE;
  DROP TABLE "products_locales" CASCADE;
  DROP TABLE "orders_items" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "trade_leads" CASCADE;
  DROP TABLE "delivery_zones" CASCADE;
  DROP TABLE "delivery_zones_locales" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_locales" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "site_settings_locales" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_products_uses";
  DROP TYPE "public"."enum_products_brand";
  DROP TYPE "public"."enum_products_category";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_city";
  DROP TYPE "public"."enum_trade_leads_business_type";
  DROP TYPE "public"."enum_trade_leads_machine";
  DROP TYPE "public"."enum_trade_leads_assigned_to";
  DROP TYPE "public"."enum_trade_leads_stage";
  DROP TYPE "public"."enum_delivery_zones_city";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_users_city";`)
}
