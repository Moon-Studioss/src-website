import type { OrderItem } from "../order.ts";
import {
  pgTable,
  uuid,
  text,
  date,
  boolean,
  jsonb,
  timestamp,
  serial,
  integer,
} from "drizzle-orm/pg-core";

// ─── Project Requests ────────────────────────────────────────────
export const requests = pgTable("requests", {
  id:           uuid("id").primaryKey().defaultRandom(),
  refCode:      text("ref_code").unique().notNull(),          // SRC-PRJ-7K2M9P (older ones: SRC-7K2M)
  createdAt:    timestamp("created_at").defaultNow().notNull(),
  updatedAt:    timestamp("updated_at").defaultNow().notNull(),

  // Student info
  studentName:  text("student_name").notNull(),
  college:      text("college").notNull(),                    // or the school, for STEM
  phone:        text("phone").notNull(),
  whatsapp:     text("whatsapp"),
  email:        text("email").notNull(),                      // "" when a STEM student gave none

  // Project info
  category:     text("category").notNull(),                   // stem|eng (older rows have a project type: web, iot... = eng)
  title:        text("title").notNull(),
  description:  text("description").notNull(),
  deliverable:  text("deliverable").notNull(),                // ticked NEEDS ids joined by commas (lib/utils/helpers.ts)
  techNotes:    text("tech_notes"),
  branchAnswers: jsonb("branch_answers"),                     // extra answers, e.g. { class: "9" } for STEM
  deadline:     date("deadline").notNull(),
  budgetBand:   text("budget_band").notNull(),

  // Extra
  extraNotes:   text("extra_notes"),
  source:       text("source"),                               // how they heard about us

  // Admin fields
  status:       text("status").default("new").notNull(),      // new|reviewing|accepted|rejected|in_progress|completed
  starred:      boolean("starred").default(false).notNull(),
  adminNotes:   text("admin_notes"),
  priceQuoted:  integer("price_quoted"),                      // paise, agreed with the student. null = not agreed yet
  amountPaid:   integer("amount_paid").default(0).notNull(),  // paise, advance and later payments together
  rejectedAt:   timestamp("rejected_at"),                     // set when rejected; used for 3-month auto-delete
});

// ─── Attachments ─────────────────────────────────────────────────
export const attachments = pgTable("attachments", {
  id:          uuid("id").primaryKey().defaultRandom(),
  requestId:   uuid("request_id").references(() => requests.id, { onDelete: "cascade" }).notNull(),
  storageKey:  text("storage_key").notNull(),                 // Uploadthing file key
  fileName:    text("file_name").notNull(),
  fileUrl:     text("file_url").notNull(),                    // Uploadthing public URL
  sizeBytes:   serial("size_bytes"),
  mimeType:    text("mime_type"),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

// ─── Settings ──────────────────────────────────────────────────────
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  adminPassword: text("admin_password").notNull(),          // scrambled, see lib/password.ts
  isUnderConstruction: boolean("is_under_construction").default(false).notNull(),
  isStoreUnderConstruction: boolean("is_store_under_construction").default(false).notNull(),
  autoDeleteTimer: integer("auto_delete_timer").default(2880).notNull(), // default 2 days in minutes
  overdueDeleteTimer: integer("overdue_delete_timer").default(15).notNull(), // default 15 days
  deliveryFee: integer("delivery_fee"),                     // paise. null = told on the phone (see deliveryFor in lib/order.ts)
  freeDeliveryFrom: integer("free_delivery_from"),          // paise. Items total from which delivery is free. null = never
  whatsappTemplate: text("whatsapp_template").default("Hi {name}, this is regarding your project request {ref} ({title}). I can take this up. Let's discuss the details.").notNull(),
});

// ─── Wrong logins (admin) ────────────────────────────────────────
export const loginAttempts = pgTable("login_attempts", {
  who:   text("who").primaryKey(),                       // visitor's IP address
  tries: integer("tries").default(1).notNull(),
  since: timestamp("since").defaultNow().notNull(),      // start of the 15-minute window (lib/login-limit.ts)
});

// ─── Product Categories ──────────────────────────────────────────
export const productCategories = pgTable("product_categories", {
  id:        uuid("id").primaryKey().defaultRandom(),
  name:      text("name").notNull().unique(),
  slug:      text("slug").unique(),                      // URL name, set once on create (see lib/store.ts)
  image:     text("image"),                              // tile photo URL
  section:   text("section").notNull().default("parts"),  // store tab: "parts" (Components) or "3d" (3D Print)
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Products ────────────────────────────────────────────────────
export const products = pgTable("products", {
  id:          uuid("id").primaryKey().defaultRandom(),
  name:        text("name").notNull(),
  description: text("description"),
  price:       integer("price").notNull(),              // price in INR paise (e.g. 49900 = ₹499)
  category:    text("category"),                        // free-form text, linked to productCategories.name
  images:      jsonb("images").$type<string[]>().default([]),
  inStock:     boolean("in_stock").default(true).notNull(),
  stock:       integer("stock"),                        // how many are left. null = not counted. 0 always comes with inStock = false
  featured:    boolean("featured").default(false).notNull(),
  slug:        text("slug").unique(),                   // /store?p=<slug>; set once on create, never changes on rename
  sku:         text("sku"),
  brand:       text("brand"),
  mrp:         integer("mrp"),                          // paise; only set when there is a real MRP to show
  highlights:  jsonb("highlights").$type<string[]>().default([]),
  specs:       jsonb("specs").$type<{ label: string; value: string }[]>().default([]),
  docUrl:      text("doc_url"),                         // Google Drive link to a product document; download icon shows only when set
  orderCount:  integer("order_count").default(0).notNull(),  // paid orders with this product in them (lib/orders.ts)
  createdAt:   timestamp("created_at").defaultNow().notNull(),
  updatedAt:   timestamp("updated_at").defaultNow().notNull(),
});

// ─── Store orders (checkout window) ──────────────────────────────
export const orders = pgTable("orders", {
  id:         uuid("id").primaryKey().defaultRandom(),      // secret: whoever has it can still edit the unpaid order
  code:       text("code").notNull().unique(),              // SRC-ORD-7K2M9P, the ID the customer sees
  status:     text("status").default("pending_payment").notNull(), // pending_payment|cod_new|packing|shipped|delivered|cancelled, changed only in lib/orders.ts
  paymentMethod: text("payment_method").$type<"online" | "cod">().default("online").notNull(),
  name:       text("name").notNull(),
  phone:      text("phone").notNull(),
  email:      text("email").notNull(),
  street:     text("street").notNull(),
  landmark:   text("landmark").default("").notNull(),
  city:       text("city").notNull(),
  state:      text("state").notNull(),
  pincode:    text("pincode").notNull(),
  items:      jsonb("items").$type<OrderItem[]>().notNull(), // names and prices as they were on the day
  itemsTotal: integer("items_total").notNull(),             // paise, without delivery
  deliveryCost: integer("delivery_cost"),                   // paise, from the settings or agreed on the phone. null = not decided yet, 0 = free
  paymentId:  text("payment_id").unique(),                  // gateway payment ID or UPI reference; one payment pays one order
  paidAt:     timestamp("paid_at"),                         // money received: online payment, or the cash at the door
  refundedAt: timestamp("refunded_at"),                     // a paid order was cancelled and the money sent back
  courier:    text("courier"),
  trackingNo: text("tracking_no"),
  createdAt:  timestamp("created_at").defaultNow().notNull(),
  updatedAt:  timestamp("updated_at").defaultNow().notNull(),
});

// ─── Projects we've built (home page) ────────────────────────────
export const projects = pgTable("projects", {
  id:          uuid("id").primaryKey().defaultRandom(),
  level:       text("level").notNull().default("eng"),  // home-page switch: "eng" (B.Tech) or "stem" (school)
  title:       text("title").notNull(),
  description: text("description").notNull(),
  category:    text("category").notNull(),              // a key of KINDS in lib/projects.ts; sets the icon and colour
  tag:         text("tag"),                             // label on the card, when the kind's own name does not fit
  image:       text("image"),                           // photo URL; without one the card shows the icon
  createdAt:   timestamp("created_at").defaultNow().notNull(),
  updatedAt:   timestamp("updated_at").defaultNow().notNull(),
});

// ─── Types ───────────────────────────────────────────────────────
export type Request         = typeof requests.$inferSelect;
export type NewRequest      = typeof requests.$inferInsert;
export type Attachment      = typeof attachments.$inferSelect;
export type Settings        = typeof settings.$inferSelect;
export type Product         = typeof products.$inferSelect;
export type ProductCategory = typeof productCategories.$inferSelect;
export type Project         = typeof projects.$inferSelect;
