import { relations } from "drizzle-orm";
import { products, images } from "./schema";

export const productsRelations = relations(products, ({ many }) => ({
  images: many(images),
}));

export const imagesRelations = relations(images, ({ one }) => ({
  product: one(products, { fields: [images.productId], references: [products.id] }),
}));
