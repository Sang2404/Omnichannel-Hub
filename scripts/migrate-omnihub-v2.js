/**
 * scripts/migrate-omnihub-v2.js
 * Idempotent PostgreSQL DDL migration + data enrichment for Omnichannel-Hub v2:
 * - ConversationChannel enum & Conversation/Message omnichannel fields
 * - OrderStatus.RETURNED & Order lifecycle timestamps (shippedAt, completedAt, returnedAt)
 * - Product imageUrl, costPrice & ProductVariant table + foreign keys
 * - Non-destructive enrichment of existing products & sample omnichannel conversations
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runSql(label, sql) {
  try {
    await prisma.$executeRawUnsafe(sql);
    console.log(`✅ [DDL] ${label}`);
  } catch (err) {
    console.warn(`⚠️ [DDL Notice] ${label}: ${err.message}`);
  }
}

async function main() {
  console.log('🚀 Starting OmniHub v2 schema migration & enrichment...');

  // 1. Enums
  await runSql(
    'Add RETURNED to OrderStatus',
    `ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'RETURNED';`
  );
  await runSql(
    'Add PRODUCT_CARD to MessageType',
    `ALTER TYPE "MessageType" ADD VALUE IF NOT EXISTS 'PRODUCT_CARD';`
  );
  await runSql(
    'Create ConversationChannel enum',
    `DO $$ BEGIN
      CREATE TYPE "ConversationChannel" AS ENUM ('FB_MESSENGER', 'FB_COMMENT', 'FB_LIVESTREAM', 'SHOPEE_CHAT');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;`
  );

  // 2. Product columns & ProductVariant table
  await runSql(
    'Add imageUrl & costPrice to Product',
    `ALTER TABLE "Product"
      ADD COLUMN IF NOT EXISTS "imageUrl" TEXT,
      ADD COLUMN IF NOT EXISTS "costPrice" DOUBLE PRECISION NOT NULL DEFAULT 0;`
  );

  await runSql(
    'Create ProductVariant table',
    `CREATE TABLE IF NOT EXISTS "ProductVariant" (
      "id" TEXT NOT NULL,
      "productId" TEXT NOT NULL,
      "sku" TEXT NOT NULL,
      "size" TEXT,
      "color" TEXT,
      "price" DOUBLE PRECISION NOT NULL,
      "costPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "stock" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );`
  );

  await runSql(
    'ProductVariant unique & index',
    `CREATE UNIQUE INDEX IF NOT EXISTS "ProductVariant_sku_key" ON "ProductVariant"("sku");
     CREATE INDEX IF NOT EXISTS "ProductVariant_productId_idx" ON "ProductVariant"("productId");`
  );

  // 3. Order columns
  await runSql(
    'Add shippedAt, completedAt, returnedAt to Order',
    `ALTER TABLE "Order"
      ADD COLUMN IF NOT EXISTS "shippedAt" TIMESTAMP(3),
      ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3),
      ADD COLUMN IF NOT EXISTS "returnedAt" TIMESTAMP(3);`
  );

  // 4. OrderItem & StockAuditLog variantId
  await runSql(
    'Add variantId to OrderItem',
    `ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "variantId" TEXT;`
  );
  await runSql(
    'Add OrderItem variantId FK',
    `DO $$ BEGIN
      ALTER TABLE "OrderItem"
        ADD CONSTRAINT "OrderItem_variantId_fkey"
        FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;`
  );
  await runSql(
    'Index OrderItem variantId',
    `CREATE INDEX IF NOT EXISTS "OrderItem_variantId_idx" ON "OrderItem"("variantId");`
  );

  await runSql(
    'Add variantId to StockAuditLog',
    `ALTER TABLE "StockAuditLog" ADD COLUMN IF NOT EXISTS "variantId" TEXT;`
  );
  await runSql(
    'Add StockAuditLog variantId FK',
    `DO $$ BEGIN
      ALTER TABLE "StockAuditLog"
        ADD CONSTRAINT "StockAuditLog_variantId_fkey"
        FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;`
  );
  await runSql(
    'Index StockAuditLog variantId',
    `CREATE INDEX IF NOT EXISTS "StockAuditLog_variantId_idx" ON "StockAuditLog"("variantId");`
  );

  // 5. Conversation & Message columns
  await runSql(
    'Add omnichannel columns to Conversation',
    `ALTER TABLE "Conversation"
      ADD COLUMN IF NOT EXISTS "channel" "ConversationChannel" NOT NULL DEFAULT 'FB_MESSENGER',
      ADD COLUMN IF NOT EXISTS "unreadCount" INTEGER NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "hasOrder" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "postTitle" TEXT;`
  );
  await runSql(
    'Index Conversation channel',
    `CREATE INDEX IF NOT EXISTS "Conversation_channel_idx" ON "Conversation"("channel");`
  );

  await runSql(
    'Add isHidden & metadata to Message',
    `ALTER TABLE "Message"
      ADD COLUMN IF NOT EXISTS "isHidden" BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS "metadata" JSONB;`
  );

  console.log('\n🌱 Enriching existing products with costPrice, imageUrl, and Size/Color variants...');
  const products = await prisma.product.findMany({ include: { variants: true } });

  const catalogEnrichment = {
    'PROD-JEANS-001': {
      imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=300&q=80',
      costPrice: 140000,
      variants: [
        { suffix: 'M-BLUE', size: 'M', color: 'Xanh Đậm', ratio: 0.35 },
        { suffix: 'L-BLUE', size: 'L', color: 'Xanh Đậm', ratio: 0.4 },
        { suffix: 'XL-BLACK', size: 'XL', color: 'Đen', ratio: 0.25 },
      ],
    },
    'PROD-TSHIRT-002': {
      imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&q=80',
      costPrice: 80000,
      variants: [
        { suffix: 'M-WHITE', size: 'M', color: 'Trắng', ratio: 0.4 },
        { suffix: 'L-BLACK', size: 'L', color: 'Đen', ratio: 0.4 },
        { suffix: 'XL-NAVY', size: 'XL', color: 'Xanh Navy', ratio: 0.2 },
      ],
    },
    'PROD-JACKET-003': {
      imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=300&q=80',
      costPrice: 260000,
      variants: [
        { suffix: 'L-BLACK', size: 'L', color: 'Đen', ratio: 0.55 },
        { suffix: 'XL-GRAY', size: 'XL', color: 'Xám Ghi', ratio: 0.45 },
      ],
    },
  };

  for (const prod of products) {
    const preset = catalogEnrichment[prod.sku] || {
      imageUrl: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=300&q=80',
      costPrice: Math.round(prod.price * 0.58),
      variants: [
        { suffix: 'M-STD', size: 'M', color: 'Tiêu chuẩn', ratio: 0.5 },
        { suffix: 'L-STD', size: 'L', color: 'Tiêu chuẩn', ratio: 0.5 },
      ],
    };

    await prisma.product.update({
      where: { id: prod.id },
      data: {
        imageUrl: prod.imageUrl || preset.imageUrl,
        costPrice: prod.costPrice > 0 ? prod.costPrice : preset.costPrice,
      },
    });

    if (!prod.variants || prod.variants.length === 0) {
      let remaining = prod.stock;
      for (let i = 0; i < preset.variants.length; i++) {
        const v = preset.variants[i];
        const qty = i === preset.variants.length - 1 ? Math.max(0, remaining) : Math.floor(prod.stock * v.ratio);
        remaining -= qty;
        await prisma.productVariant.upsert({
          where: { sku: `${prod.sku}-${v.suffix}` },
          update: {},
          create: {
            productId: prod.id,
            sku: `${prod.sku}-${v.suffix}`,
            size: v.size,
            color: v.color,
            price: prod.price,
            costPrice: preset.costPrice,
            stock: qty,
          },
        });
      }
      console.log(`   ✔ Enriched ${prod.sku} (${prod.name}) with ${preset.variants.length} variants`);
    }
  }

  // Update hasOrder flag on existing conversations whose customer already has orders
  const allConvs = await prisma.conversation.findMany({
    include: { customer: { include: { _count: { select: { orders: true } } } } },
  });
  for (const conv of allConvs) {
    const hasOrd = (conv.customer?._count?.orders || 0) > 0;
    if (hasOrd && !conv.hasOrder) {
      await prisma.conversation.update({
        where: { id: conv.id },
        data: { hasOrder: true },
      });
    }
  }

  // Ensure sample FB_LIVESTREAM & SHOPEE_CHAT conversations exist for instant demo
  const customers = await prisma.customer.findMany();
  const kha = customers.find((c) => c.name.includes('Khá')) || customers[0];
  const liem = customers.find((c) => c.name.includes('Liêm')) || customers[0];

  if (kha) {
    const existingLive = await prisma.conversation.findFirst({
      where: { channel: 'FB_LIVESTREAM' },
    });
    if (!existingLive) {
      const liveConv = await prisma.conversation.create({
        data: {
          customerId: kha.id,
          channel: 'FB_LIVESTREAM',
          postTitle: 'LIVESTREAM XẢ KHO ÁO KHOÁC & THUN UNISEX - GIẢM 30%',
          unreadCount: 1,
          hasOrder: false,
          lastMessage: 'Chốt 1 áo khoác gió đen size L nha shop, SĐT 0933888999',
          lastActiveAt: new Date(),
        },
      });
      await prisma.message.create({
        data: {
          conversationId: liveConv.id,
          senderType: 'CUSTOMER',
          content: 'Chốt 1 áo khoác gió đen size L nha shop, SĐT 0933888999',
        },
      });
      console.log('   ✔ Created sample FB_LIVESTREAM conversation with phone comment');
    }
  }

  if (liem) {
    const existingShopee = await prisma.conversation.findFirst({
      where: { channel: 'SHOPEE_CHAT' },
    });
    if (!existingShopee) {
      const shopeeConv = await prisma.conversation.create({
        data: {
          customerId: liem.id,
          channel: 'SHOPEE_CHAT',
          unreadCount: 1,
          hasOrder: true,
          lastMessage: 'Shop ơi mẫu áo T-Shirt Cotton màu trắng còn size M giao nhanh HCM không ạ?',
          lastActiveAt: new Date(),
        },
      });
      await prisma.message.create({
        data: {
          conversationId: shopeeConv.id,
          senderType: 'CUSTOMER',
          content: 'Shop ơi mẫu áo T-Shirt Cotton màu trắng còn size M giao nhanh HCM không ạ?',
        },
      });
      console.log('   ✔ Created sample SHOPEE_CHAT conversation');
    }
  }

  console.log('\n🎉 OmniHub v2 migration & enrichment completed successfully!');
}

main()
  .catch((err) => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
