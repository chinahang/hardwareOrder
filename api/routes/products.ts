import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { createRouter, publicQuery } from "../middleware";
import { products, images } from "@db/schema";
import { getDb } from "../queries/connection";
import { Errors } from "@contracts/errors";
import { existsSync, unlinkSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const IMAGES_DIR = resolve(process.env.SQLITE_PATH || "./data/app.db", "..", "images");

const productInput = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  spec: z.string().default(""),
  availablePieces: z.number().int().min(0).default(0),
  quantityPerPiece: z.number().int().min(1).default(1),
  costPrice: z.number().min(0).default(0),
  retailPrice: z.number().min(0).default(0),
  wholesalePrice: z.number().min(0).default(0),
  shelfLocation: z.string().default(""),
});

const listInput = z.object({
  search: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export const productsRouter = createRouter({
  list: publicQuery.input(listInput).query(({ input }) => {
    const db = getDb();
    const { search, page, pageSize } = input;
    const offset = (page - 1) * pageSize;
    const like = search ? `%${search}%` : undefined;
    const where = like
      ? sql`${products.name} LIKE ${like} OR ${products.sku} LIKE ${like}`
      : undefined;

    const countRow = db.select({ count: sql<number>`count(*)` }).from(products).where(where).get();
    const items = db.query.products.findMany({
      where,
      orderBy: (products, { desc }) => [desc(products.createdAt)],
      limit: pageSize,
      offset,
      with: { images: { orderBy: (images, { desc }) => [desc(images.sortOrder)] } },
    }).sync();

    return { items, total: countRow?.count ?? 0, page, pageSize };
  }),

  get: publicQuery.input(z.object({ id: z.number() })).query(({ input }) => {
    const db = getDb();
    const product = db.query.products.findFirst({
      where: eq(products.id, input.id),
      with: { images: { orderBy: (images, { desc }) => [desc(images.sortOrder)] } },
    });
    if (!product) throw Errors.notFound("产品不存在");
    return product;
  }),

  create: publicQuery.input(productInput).mutation(({ input }) => {
    const db = getDb();
    const existing = db.select().from(products).where(eq(products.sku, input.sku)).get();
    if (existing) throw Errors.badRequest("货号已存在");
    return db.insert(products).values(input).returning().get();
  }),

  update: publicQuery.input(productInput.extend({ id: z.number() })).mutation(({ input }) => {
    const db = getDb();
    const { id, ...data } = input;
    const existing = db.select().from(products).where(eq(products.sku, data.sku)).get();
    if (existing && existing.id !== id) throw Errors.badRequest("货号已存在");
    const result = db.update(products).set({ ...data, updatedAt: new Date() }).where(eq(products.id, id)).returning().get();
    if (!result) throw Errors.notFound("产品不存在");
    return result;
  }),

  delete: publicQuery.input(z.object({ id: z.number() })).mutation(({ input }) => {
    const db = getDb();
    const productImages = db.select().from(images).where(eq(images.productId, input.id)).all();
    for (const img of productImages) {
      const fp = resolve(IMAGES_DIR, img.filename);
      if (existsSync(fp)) unlinkSync(fp);
    }
    db.delete(products).where(eq(products.id, input.id)).run();
    return { ok: true };
  }),

  toggleCostPrice: publicQuery.input(z.object({ id: z.number() })).mutation(({ input }) => {
    const db = getDb();
    const product = db.select().from(products).where(eq(products.id, input.id)).get();
    if (!product) throw Errors.notFound("产品不存在");
    return db.update(products).set({ showCostPrice: !product.showCostPrice, updatedAt: new Date() }).where(eq(products.id, input.id)).returning().get();
  }),

  uploadImage: publicQuery
    .input(z.object({ productId: z.number(), filename: z.string(), data: z.string() }))
    .mutation(({ input }) => {
      const db = getDb();
      const product = db.select().from(products).where(eq(products.id, input.productId)).get();
      if (!product) throw Errors.notFound("产品不存在");

      if (!existsSync(IMAGES_DIR)) mkdirSync(IMAGES_DIR, { recursive: true });
      const ext = input.filename.split(".").pop()?.toLowerCase() ?? "jpg";
      const safeName = `${input.productId}_${Date.now()}.${ext}`;
      writeFileSync(resolve(IMAGES_DIR, safeName), Buffer.from(input.data, "base64"));

      const maxSort = db.select({ max: sql<number>`coalesce(max(${images.sortOrder}), -1)` })
        .from(images).where(eq(images.productId, input.productId)).get();

      return db.insert(images).values({ productId: input.productId, filename: safeName, sortOrder: (maxSort?.max ?? -1) + 1 }).returning().get();
    }),

  deleteImage: publicQuery.input(z.object({ id: z.number() })).mutation(({ input }) => {
    const db = getDb();
    const img = db.select().from(images).where(eq(images.id, input.id)).get();
    if (!img) throw Errors.notFound("图片不存在");
    const fp = resolve(IMAGES_DIR, img.filename);
    if (existsSync(fp)) unlinkSync(fp);
    db.delete(images).where(eq(images.id, input.id)).run();
    return { ok: true };
  }),
});
