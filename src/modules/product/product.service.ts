import { prisma } from '../../config/database';
import { ApiError } from '../../shared/utils/api-error';
import { ShopeeService } from '../../integrations/shopee/shopee.service';
import { getSocketServer } from '../../config/socket';
import { z } from 'zod';
import {
  createProductSchema,
  updateProductSchema,
  queryProductSchema,
  adjustStockSchema,
} from './product.validation';

type CreateProductInput = z.infer<typeof createProductSchema>;
type UpdateProductInput = z.infer<typeof updateProductSchema>;
type QueryProductInput = z.infer<typeof queryProductSchema>;
type AdjustStockInput = z.infer<typeof adjustStockSchema>;

const shopeeService = new ShopeeService();

export class ProductService {
  /**
   * Helper function to serialize Shopee product mappings cleanly.
   * Converts BigInt fields to String to prevent JSON serialization errors.
   */
  private serializeProduct(product: any) {
    if (product && product.shopeeItemMapping) {
      product.shopeeItemMapping.shopeeItemId = product.shopeeItemMapping.shopeeItemId.toString();
    }
    return product;
  }

  /**
   * Creates a new Product with optional Size/Color variants and Shopee mapping.
   */
  async createProduct(input: CreateProductInput) {
    const existingProduct = await prisma.product.findUnique({
      where: { sku: input.sku },
    });

    if (existingProduct) {
      throw ApiError.badRequest(`SKU '${input.sku}' already exists`);
    }

    const { shopeePrice, shopeeItemId, variants, ...productData } = input;
    const computedStock =
      variants && variants.length > 0
        ? variants.reduce((sum, v) => sum + (v.stock || 0), 0)
        : productData.stock;

    const product = await prisma.$transaction(async (tx) => {
      const newProduct = await tx.product.create({
        data: {
          ...productData,
          stock: computedStock,
        },
      });

      if (variants && variants.length > 0 && tx.productVariant?.createMany) {
        await tx.productVariant.createMany({
          data: variants.map((v) => ({
            productId: newProduct.id,
            sku: v.sku,
            size: v.size || null,
            color: v.color || null,
            price: v.price || productData.price,
            costPrice: v.costPrice ?? productData.costPrice ?? 0,
            stock: v.stock,
          })),
        });
      }

      if (shopeeItemId && shopeePrice) {
        await tx.shopeeProductMapping.create({
          data: {
            productId: newProduct.id,
            shopeeItemId: BigInt(shopeeItemId),
            shopeePrice,
          },
        });
      }

      if (computedStock > 0 && tx.stockAuditLog?.create) {
        await tx.stockAuditLog.create({
          data: {
            productId: newProduct.id,
            changeQty: computedStock,
            previousStock: 0,
            newStock: computedStock,
            type: 'MANUAL_IMPORT',
            note: 'Khởi tạo tồn kho ban đầu khi tạo sản phẩm mới',
          },
        });
      }

      return tx.product.findUnique({
        where: { id: newProduct.id },
        include: { shopeeItemMapping: true, variants: { orderBy: { createdAt: 'asc' } } },
      });
    });

    return this.serializeProduct(product);
  }

  /**
   * Retrieves list of Products with search query and pagination.
   */
  async listProducts(query: QueryProductInput) {
    const { page, limit, search } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { sku: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, products] = await prisma.$transaction([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          shopeeItemMapping: true,
          variants: { orderBy: { createdAt: 'asc' } },
        },
      }),
    ]);

    const serializedProducts = products.map((p) => this.serializeProduct(p));

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      products: serializedProducts,
    };
  }

  /**
   * Retrieves a single Product by ID.
   */
  async getProductById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        shopeeItemMapping: true,
        variants: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    return this.serializeProduct(product);
  }

  /**
   * Updates an existing Product, its variants, and Shopee product mapping.
   */
  async updateProduct(id: string, input: UpdateProductInput) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { shopeeItemMapping: true, variants: true },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    if (input.sku && input.sku !== product.sku) {
      const existingSku = await prisma.product.findUnique({
        where: { sku: input.sku },
      });
      if (existingSku) {
        throw ApiError.badRequest(`SKU '${input.sku}' already exists`);
      }
    }

    const { shopeePrice, shopeeItemId, variants, ...productData } = input;
    const nextStock =
      variants && variants.length > 0
        ? variants.reduce((sum, v) => sum + (v.stock || 0), 0)
        : productData.stock !== undefined
        ? productData.stock
        : product.stock;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...productData,
          stock: nextStock,
        },
      });

      if (variants && tx.productVariant) {
        const incomingIds = variants.filter((v) => v.id).map((v) => v.id as string);
        await tx.productVariant.deleteMany({
          where: {
            productId: id,
            ...(incomingIds.length > 0 ? { id: { notIn: incomingIds } } : {}),
          },
        });

        for (const v of variants) {
          if (v.id) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                sku: v.sku,
                size: v.size || null,
                color: v.color || null,
                price: v.price,
                costPrice: v.costPrice ?? input.costPrice ?? product.costPrice ?? 0,
                stock: v.stock,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: id,
                sku: v.sku,
                size: v.size || null,
                color: v.color || null,
                price: v.price,
                costPrice: v.costPrice ?? input.costPrice ?? product.costPrice ?? 0,
                stock: v.stock,
              },
            });
          }
        }
      }

      if (nextStock !== product.stock && tx.stockAuditLog?.create) {
        await tx.stockAuditLog.create({
          data: {
            productId: id,
            changeQty: nextStock - product.stock,
            previousStock: product.stock,
            newStock: nextStock,
            type: 'STOCK_ADJUST',
            note: 'Cập nhật tồn kho từ form chỉnh sửa sản phẩm',
          },
        });
      }

      if (shopeeItemId && shopeePrice) {
        await tx.shopeeProductMapping.upsert({
          where: { productId: id },
          update: {
            shopeeItemId: BigInt(shopeeItemId),
            shopeePrice,
          },
          create: {
            productId: id,
            shopeeItemId: BigInt(shopeeItemId),
            shopeePrice,
          },
        });
      }

      return tx.product.findUnique({
        where: { id },
        include: { shopeeItemMapping: true, variants: { orderBy: { createdAt: 'asc' } } },
      });
    });

    if (updated?.shopeeItemMapping && nextStock !== product.stock) {
      shopeeService.updateStock(updated.shopeeItemMapping.shopeeItemId, nextStock).catch(() => {});
    }

    return this.serializeProduct(updated);
  }

  /**
   * Adjusts product or variant stock (Import / Stocktaking) and writes StockAuditLog.
   */
  async adjustStock(productId: string, input: AdjustStockInput) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { shopeeItemMapping: true, variants: true },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const updated = await prisma.$transaction(async (tx) => {
      let prevTotalStock = product.stock;
      let newTotalStock = product.stock + input.changeQty;

      if (input.variantId && tx.productVariant) {
        const variant = product.variants.find((v) => v.id === input.variantId);
        if (!variant) {
          throw ApiError.notFound('Product variant not found');
        }
        const nextVarStock = variant.stock + input.changeQty;
        if (nextVarStock < 0) {
          throw ApiError.badRequest(`Tồn kho biến thể không đủ để giảm (Hiện có: ${variant.stock})`);
        }

        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stock: nextVarStock },
        });

        const allVariants = await tx.productVariant.findMany({ where: { productId } });
        newTotalStock = allVariants.reduce((sum, v) => sum + v.stock, 0);
      } else {
        if (newTotalStock < 0) {
          throw ApiError.badRequest(`Tồn kho sản phẩm không đủ để giảm (Hiện có: ${product.stock})`);
        }
      }

      await tx.product.update({
        where: { id: productId },
        data: { stock: newTotalStock },
      });

      if (tx.stockAuditLog?.create) {
        await tx.stockAuditLog.create({
          data: {
            productId,
            variantId: input.variantId || null,
            changeQty: input.changeQty,
            previousStock: prevTotalStock,
            newStock: newTotalStock,
            type: input.type || (input.changeQty > 0 ? 'MANUAL_IMPORT' : 'STOCK_ADJUST'),
            note:
              input.note ||
              (input.changeQty > 0
                ? `Nhập bổ sung +${input.changeQty} sản phẩm vào kho`
                : `Kiểm kê điều chỉnh ${input.changeQty} sản phẩm`),
          },
        });
      }

      return tx.product.findUnique({
        where: { id: productId },
        include: { shopeeItemMapping: true, variants: { orderBy: { createdAt: 'asc' } } },
      });
    });

    if (updated?.shopeeItemMapping) {
      shopeeService.updateStock(updated.shopeeItemMapping.shopeeItemId, updated.stock).catch(() => {});
    }

    try {
      const io = getSocketServer();
      io.emit('stock:synced', {
        productId,
        newStock: updated?.stock ?? 0,
      });
    } catch {}

    return this.serializeProduct(updated);
  }

  /**
   * Deletes a Product by ID.
   */
  async deleteProduct(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    await prisma.product.delete({
      where: { id },
    });

    return { id, message: 'Product deleted successfully' };
  }

  /**
   * Retrieves stock audit trail / log history for a specific product.
   */
  async getStockLogs(productId: string) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw ApiError.notFound('Product not found');
    }

    const logs = await prisma.stockAuditLog.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        variant: {
          select: { id: true, sku: true, size: true, color: true },
        },
        order: {
          select: { orderCode: true, status: true, paymentMethod: true },
        },
      },
    });

    return logs;
  }
}
