import { z } from 'zod';

export const productVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1, 'Variant SKU is required'),
  size: z.string().optional(),
  color: z.string().optional(),
  price: z.number().positive('Variant price must be greater than 0'),
  costPrice: z.number().nonnegative('Cost price cannot be negative').optional().default(0),
  stock: z.number().int().nonnegative('Variant stock cannot be negative'),
});

export const createProductSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  price: z.number().positive('Price must be greater than 0'),
  costPrice: z.number().nonnegative('Cost price cannot be negative').optional().default(0),
  stock: z.number().int().nonnegative('Stock cannot be negative'),
  weight: z.number().int().positive('Weight must be greater than 0').default(500),
  shopeePrice: z.number().positive('Shopee price must be greater than 0').optional(),
  shopeeItemId: z.union([z.string(), z.number()]).optional().transform((v) => (v !== undefined && v !== '' ? String(v) : undefined)),
  variants: z.array(productVariantInputSchema).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const adjustStockSchema = z.object({
  variantId: z.string().optional(),
  changeQty: z.number().int().refine((n) => n !== 0, 'Quantity change cannot be 0'),
  type: z.enum(['MANUAL_IMPORT', 'STOCK_ADJUST']).optional().default('MANUAL_IMPORT'),
  note: z.string().optional(),
});

export const queryProductSchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 50)),
  search: z.string().optional(),
});
