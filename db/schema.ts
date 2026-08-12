import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  sku: text("sku").notNull().unique(),
  spec: text("spec").notNull().default(""),
  availablePieces: integer("available_pieces").notNull().default(0),
  quantityPerPiece: integer("quantity_per_piece").notNull().default(1),
  costPrice: real("cost_price").notNull().default(0),
  retailPrice: real("retail_price").notNull().default(0),
  wholesalePrice: real("wholesale_price").notNull().default(0),
  shelfLocation: text("shelf_location").notNull().default(""),
  showCostPrice: integer("show_cost_price", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export const images = sqliteTable("images", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});
