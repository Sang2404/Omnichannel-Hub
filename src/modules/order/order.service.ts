import { prisma } from '../../config/database';
import { ApiError } from '../../shared/utils/api-error';
import { GhnService } from '../../integrations/ghn/ghn.service';
import { PayosService } from '../../integrations/payos/payos.service';
import { FacebookService } from '../../integrations/facebook/facebook.service';
import { ShopeeService } from '../../integrations/shopee/shopee.service';
import { NotificationService } from '../notification/notification.service';
import { getSocketServer } from '../../config/socket';
import { OrderStatus, OrderChannel, PaymentMethod, PaymentStatus } from '@prisma/client';
import { z } from 'zod';
import { createOrderSchema, queryOrderSchema } from './order.validation';
import { logger } from '../../shared/utils/logger';

type CreateOrderInput = z.infer<typeof createOrderSchema>;
type QueryOrderInput = z.infer<typeof queryOrderSchema>;

const ghnService = new GhnService();
const payosService = new PayosService();
const fbService = new FacebookService();
const shopeeService = new ShopeeService();
const notificationService = new NotificationService();

export class OrderService {
  /**
   * Places a new order, calculates shipping fees, reserves/locks stock for COD or generates PayOS link for VietQR,
   * and automatically sends order confirmation/instructions to Facebook Messenger.
   */
  async placeOrder(input: CreateOrderInput) {
    const { customerId, channel, items, returnUrl, cancelUrl } = input;
    const paymentMethod = input.paymentMethod || PaymentMethod.COD;

    // 1. Fetch Customer info
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    // 2. Validate product stock and compute subtotal & total package weight
    let totalItemsAmount = 0;
    let totalWeight = 0;
    const dbProducts: any[] = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) {
        throw ApiError.notFound(`Product with ID ${item.productId} not found`);
      }

      let variant: any = null;
      if (item.variantId && typeof (prisma as any).productVariant?.findUnique === 'function') {
        variant = await (prisma as any).productVariant.findUnique({
          where: { id: item.variantId },
        });
        if (!variant || variant.productId !== product.id) {
          throw ApiError.badRequest(`Biến thể sản phẩm không hợp lệ cho '${product.name}'`);
        }
        if (variant.stock < item.quantity) {
          throw ApiError.badRequest(
            `Phân loại '${[variant.size, variant.color].filter(Boolean).join(' - ') || variant.sku}' không đủ tồn kho (Còn: ${variant.stock}, Yêu cầu: ${item.quantity})`
          );
        }
      }

      if (product.stock < item.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for product '${product.name}'. Available: ${product.stock}, Requested: ${item.quantity}`
        );
      }

      const unitPrice = variant?.price ?? product.price;
      totalItemsAmount += unitPrice * item.quantity;
      totalWeight += (product.weight || 500) * item.quantity;
      dbProducts.push({ product, variant, unitPrice, quantity: item.quantity });
    }

    // 3. Determine shipping fee
    let shippingFee = input.shippingFee;
    if (shippingFee === undefined) {
      if (customer.districtId && customer.wardCode) {
        shippingFee = await ghnService.calculateShippingFee(
          customer.districtId,
          customer.wardCode,
          totalWeight
        );
      } else {
        shippingFee = 30000; // Flat fee fallback
        logger.info(`Customer missing GHN details, falling back to default flat fee: ${shippingFee}`);
      }
    }

    const totalAmount = totalItemsAmount + shippingFee;
    const codAmount = paymentMethod === PaymentMethod.COD ? (input.codAmount ?? totalAmount) : 0;
    const initialStatus = paymentMethod === PaymentMethod.COD ? OrderStatus.PROCESSING : OrderStatus.PENDING_PAYMENT;
    const initialPaymentStatus = PaymentStatus.UNPAID;

    // 4. Create the Order and its items inside a database transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          channel,
          customerId,
          status: initialStatus,
          paymentMethod,
          paymentStatus: initialPaymentStatus,
          totalAmount,
          shippingFee,
          codAmount,
          items: {
            create: dbProducts.map((p) => ({
              productId: p.product.id,
              ...(p.variant?.id ? { variantId: p.variant.id } : {}),
              quantity: p.quantity,
              price: p.unitPrice,
            })),
          },
        },
        include: {
          items: {
            include: { product: { include: { shopeeItemMapping: true } }, variant: true },
          },
        },
      });

      // If COD, lock/decrement inventory immediately and record StockAuditLog
      if (paymentMethod === PaymentMethod.COD) {
        for (const item of dbProducts) {
          if (item.variant?.id) {
            const varAffected = await tx.$executeRaw`
              UPDATE "ProductVariant"
              SET "stock" = "stock" - ${item.quantity}, "updatedAt" = NOW()
              WHERE "id" = ${item.variant.id} AND "stock" >= ${item.quantity}
            `;
            if (varAffected === 0) {
              throw ApiError.badRequest(
                `Phân loại '${item.variant.sku}' vừa hết hàng trong quá trình chốt đơn.`
              );
            }
          }

          const affectedRows = await tx.$executeRaw`
            UPDATE "Product"
            SET "stock" = "stock" - ${item.quantity}, "updatedAt" = NOW()
            WHERE "id" = ${item.product.id} AND "stock" >= ${item.quantity}
          `;

          if (affectedRows === 0) {
            logger.warn(`[OVERSELLING PREVENTED] Product ${item.product.id} insufficient stock for Order #${newOrder.orderCode}`);
            throw ApiError.badRequest(
              `Sản phẩm '${item.product.name}' đã hết hàng trong quá trình chốt đơn (Bảo vệ chống bán âm).`
            );
          }

          const currentProd = await tx.product.findUnique({ where: { id: item.product.id } });
          const newStock = currentProd ? currentProd.stock : item.product.stock - item.quantity;

          // Record stock audit log
          if (tx.stockAuditLog?.create) {
            await tx.stockAuditLog.create({
              data: {
                productId: item.product.id,
                ...(item.variant?.id ? { variantId: item.variant.id } : {}),
                orderId: newOrder.id,
                changeQty: -item.quantity,
                previousStock: item.product.stock,
                newStock,
                type: 'AUTO_ORDER_HOLD',
                note: `Khóa tồn kho cho đơn hàng COD #${newOrder.orderCode}`,
              },
            });
          }

          // Asynchronously sync stock to Shopee
          if (item.product.shopeeItemMapping) {
            shopeeService.updateStock(item.product.shopeeItemMapping.shopeeItemId, newStock)
              .catch((err) => logger.error('Failed to sync COD stock to Shopee:', err));
          }
        }
      }

      return newOrder;
    });

    let paymentLinkData: any = null;

    // 5. Payment Automation
    if (paymentMethod === PaymentMethod.VIETQR) {
      const description = `TDMU${order.orderCode} thanh toan`;
      paymentLinkData = await payosService.createPaymentLink(
        order.orderCode,
        totalAmount,
        description,
        returnUrl || 'http://localhost:3000/payment-success',
        cancelUrl || 'http://localhost:3000/payment-cancel'
      );

      await prisma.order.update({
        where: { id: order.id },
        data: { payosPaymentId: paymentLinkData.paymentLinkId },
      });

      // Deliver payment instructions via Facebook Messenger
      if (channel === OrderChannel.FACEBOOK && customer.fbUserId) {
        try {
          const messageText = `Đơn hàng #${order.orderCode} của bạn đã được tạo!\nTổng cộng: ${totalAmount.toLocaleString('vi-VN')}đ (bao gồm ${shippingFee.toLocaleString('vi-VN')}đ ship).\nVui lòng quét mã QR hoặc truy cập link sau để thanh toán: ${paymentLinkData.checkoutUrl}`;
          await fbService.sendTextMessage(customer.fbUserId, messageText);
          if (paymentLinkData.qrCode) {
            const qrCodeUrl = `https://api.vietqr.io/image/970415-11330099-QRPAY.jpg?accountName=CONG%20TY%20GIAI%20PHAP%20SO%20BINH%20DUONG&amount=${totalAmount}&addInfo=${encodeURIComponent(description)}`;
            await fbService.sendImageMessage(customer.fbUserId, qrCodeUrl);
          }
        } catch (fbError) {
          logger.error('Failed to dispatch VietQR invoice to FB:', fbError);
        }
      }
    } else {
      // COD Confirmation Message
      if (channel === OrderChannel.FACEBOOK && customer.fbUserId) {
        try {
          const itemNames = dbProducts.map((p) => `${p.product.name} (x${p.quantity})`).join(', ');
          const codMessage = `Dạ shop đã chốt đơn thành công cho bạn #${order.orderCode}!\nSản phẩm: ${itemNames}\nTổng thanh toán khi nhận hàng (Ship COD): ${totalAmount.toLocaleString('vi-VN')}đ.\nShop đang chuẩn bị hàng và sẽ gửi mã vận đơn sớm cho bạn nhé!`;
          await fbService.sendTextMessage(customer.fbUserId, codMessage);
        } catch (fbError) {
          logger.error('Failed to dispatch COD confirmation to FB:', fbError);
        }
      }
    }

    // 6. Broadcast real-time Socket.io triggers and dispatch system notification
    try {
      const io = getSocketServer();
      io.emit('order:created', {
        orderId: order.id,
        orderCode: order.orderCode,
        channel: order.channel,
        paymentMethod: order.paymentMethod,
        totalAmount: order.totalAmount,
        status: order.status,
      });
      io.emit('kpi:updated', { orderId: order.id });
    } catch (socketErr) {}

    try {
      await notificationService.createNotification({
        title: `Đơn hàng mới #${order.orderCode} (${paymentMethod})`,
        message: `Khách hàng ${customer.name} vừa đặt đơn trị giá ${totalAmount.toLocaleString('vi-VN')}đ (${paymentMethod === PaymentMethod.COD ? 'Ship COD' : 'VietQR'}).`,
        category: 'order',
        link: '/orders',
      });
    } catch (notifErr) {}

    // Mark customer conversations as having an order (for Inbox NO_ORDER filter)
    try {
      if (typeof (prisma as any).conversation?.updateMany === 'function') {
        await (prisma as any).conversation.updateMany({
          where: { customerId },
          data: { hasOrder: true },
        });
      }
    } catch {}

    return {
      order,
      payment: paymentLinkData,
    };
  }

  /**
   * Confirms packing completion: transitions order from PROCESSING to PACKED.
   * Generates GHN tracking code if not yet generated and readies parcel for shipping.
   */
  async packOrder(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        items: { include: { product: true } },
      },
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    if (order.status !== OrderStatus.PROCESSING && order.status !== OrderStatus.PAID) {
      throw ApiError.badRequest(`Cannot pack order in status '${order.status}'. Order must be in PROCESSING or PAID status.`);
    }

    // Generate GHN shipping code if not present
    let ghnOrderCode = order.ghnOrderCode;
    if (!ghnOrderCode) {
      try {
        const customer = order.customer;
        const targetDistrictId = customer.districtId || 1544; // Default: TP. Thủ Dầu Một
        const targetWardCode = customer.wardCode || '290913';
        const targetPhone = customer.phone || '0987654321';
        const targetAddress = customer.address || 'Khu vực nội thành Bình Dương';

        const packageWeight = order.items.reduce((sum, item) => sum + (item.product?.weight || 500) * item.quantity, 0);
        const ghnItems = order.items.map((item) => ({
          name: item.product?.name || 'Sản phẩm',
          sku: item.product?.sku || 'SKU',
          quantity: item.quantity,
        }));

        ghnOrderCode = await ghnService.createShippingOrder({
          toName: customer.name || 'Khách hàng',
          toPhone: targetPhone,
          toAddress: targetAddress,
          toDistrictId: targetDistrictId,
          toWardCode: targetWardCode,
          weight: Math.max(200, packageWeight),
          items: ghnItems,
        });
      } catch (ghnErr) {
        logger.warn('Failed to call GHN API while packing, using fallback code:', ghnErr);
        ghnOrderCode = `GHN_PACK_${order.orderCode}_${Date.now().toString().slice(-4)}`;
      }
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.PACKED,
        packedAt: new Date(),
        ghnOrderCode,
      },
      include: {
        customer: true,
        items: { include: { product: true } },
      },
    });

    try {
      const io = getSocketServer();
      io.emit('order:status-changed', {
        orderId: updated.id,
        orderCode: updated.orderCode,
        newStatus: OrderStatus.PACKED,
        ghnOrderCode,
      });
    } catch (socketErr) {}

    try {
      await notificationService.createNotification({
        title: `Đã soạn đơn hàng #${updated.orderCode}`,
        message: `Đơn hàng #${updated.orderCode} đã đóng gói xong, mã vận đơn: ${ghnOrderCode}. Sẵn sàng bàn giao cho bưu tá GHN.`,
        category: 'shipping',
        link: '/orders',
      });
    } catch (notifErr) {}

    return updated;
  }

  /**
   * Hands parcel over to logistics courier (GHN): transitions PACKED -> SHIPPED.
   */
  async handoverOrder(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    if (order.status !== OrderStatus.PACKED) {
      throw ApiError.badRequest(`Cannot handover order in status '${order.status}'. Order must be PACKED first.`);
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.SHIPPED,
        shippedAt: new Date(),
      },
      include: {
        customer: true,
        items: { include: { product: true, variant: true } },
      },
    });

    try {
      const io = getSocketServer();
      io.emit('order:status-changed', {
        orderId: updated.id,
        orderCode: updated.orderCode,
        newStatus: OrderStatus.SHIPPED,
        ghnOrderCode: updated.ghnOrderCode,
      });
    } catch (socketErr) {}

    // Notify customer on Facebook Messenger with tracking code
    if (order.channel === OrderChannel.FACEBOOK && order.customer.fbUserId && order.ghnOrderCode) {
      try {
        await fbService.sendTextMessage(
          order.customer.fbUserId,
          `Đơn hàng #${order.orderCode} của bạn đã được bàn giao cho bên vận chuyển Giao Hàng Nhanh.\nMã vận đơn: ${order.ghnOrderCode}.\nBạn có thể theo dõi hành trình đơn hàng nhé!`
        );
      } catch (fbErr) {
        logger.error('Failed to send shipping handover message to FB:', fbErr);
      }
    }

    return updated;
  }

  /**
   * Processes a successful payment callback (e.g. from PayOS Webhook).
   */
  async handlePaymentSuccess(orderCode: number, payosPaymentId: string) {
    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: {
        items: {
          include: { product: { include: { shopeeItemMapping: true } } },
        },
        customer: true,
      },
    });

    if (!order) {
      throw ApiError.notFound(`Order with code ${orderCode} not found`);
    }

    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      logger.info(`Order #${orderCode} is already processed (Status: ${order.status}). Skipping callback.`);
      return order;
    }

    // Decrement stock & record StockAuditLog
    const processedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.PROCESSING,
          paymentStatus: PaymentStatus.PAID,
          payosPaymentId,
        },
      });

      for (const item of order.items) {
        if ((item as any).variantId) {
          const varAffected = await tx.$executeRaw`
            UPDATE "ProductVariant"
            SET "stock" = "stock" - ${item.quantity}, "updatedAt" = NOW()
            WHERE "id" = ${(item as any).variantId} AND "stock" >= ${item.quantity}
          `;
          if (varAffected === 0) {
            throw ApiError.badRequest(
              `Phân loại sản phẩm '${item.product.name}' đã hết hàng trong quá trình thanh toán.`
            );
          }
        }

        const affectedRows = await tx.$executeRaw`
          UPDATE "Product"
          SET "stock" = "stock" - ${item.quantity}, "updatedAt" = NOW()
          WHERE "id" = ${item.productId} AND "stock" >= ${item.quantity}
        `;

        if (affectedRows === 0) {
          logger.warn(`[OVERSELLING PREVENTED] Product ${item.productId} has insufficient stock for Order #${orderCode}. Rolling back transaction.`);
          throw ApiError.badRequest(
            `Sản phẩm '${item.product.name}' đã hết hàng trong quá trình thanh toán (Kho không đủ số lượng). Giao dịch được bảo vệ chống bán âm (Overselling Protection).`
          );
        }

        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        // Record stock audit log
        if (tx.stockAuditLog?.create && product) {
          await tx.stockAuditLog.create({
            data: {
              productId: item.productId,
              orderId: order.id,
              changeQty: -item.quantity,
              previousStock: product.stock + item.quantity,
              newStock: product.stock,
              type: 'AUTO_ORDER_HOLD',
              note: `Thanh toán thành công PayOS cho đơn #${orderCode}`,
            },
          });
        }

        // Synchronize stock with Shopee
        if (product && item.product.shopeeItemMapping) {
          const shopeeMapping = item.product.shopeeItemMapping;
          shopeeService.updateStock(shopeeMapping.shopeeItemId, product.stock)
            .then((success) => {
              if (success) {
                logger.info(`Stock synced successfully to Shopee item ${shopeeMapping.shopeeItemId.toString()}`);
                const io = getSocketServer();
                io.emit('stock:synced', {
                  productId: product.id,
                  shopeeItemId: shopeeMapping.shopeeItemId.toString(),
                  newStock: product.stock,
                });
              }
            });
        }
      }

      return updated;
    });

    // Socket & notification
    try {
      const io = getSocketServer();
      io.emit('order:status-changed', {
        orderId: order.id,
        orderCode: order.orderCode,
        newStatus: OrderStatus.PROCESSING,
      });
      io.emit('kpi:updated', {
        revenueIncrement: order.totalAmount - order.shippingFee,
        orderId: order.id,
      });
    } catch (socketErr) {}

    try {
      await notificationService.createNotification({
        title: `Thanh toán thành công #${orderCode}`,
        message: `Khách hàng ${order.customer?.name || 'Khách hàng'} đã thanh toán ${(order.totalAmount || 0).toLocaleString('vi-VN')}đ qua PayOS VietQR.`,
        category: 'order',
        link: '/orders',
      });
    } catch (notifErr) {}

    if (order.channel === OrderChannel.FACEBOOK && order.customer.fbUserId) {
      try {
        await fbService.sendTextMessage(
          order.customer.fbUserId,
          `Cảm ơn bạn! Đơn hàng #${orderCode} đã được thanh toán thành công.\nShop đang tiến hành chuẩn bị hàng cho bạn nhé!`
        );
      } catch (fbError) {}
    }

    // 5. Automated GHN Shipping Order Dispatch (With sandbox/missing-details fallback)
    const customer = order.customer;
    const targetDistrictId = customer?.districtId || 1544; // Default: TP. Thủ Dầu Một
    const targetWardCode = customer?.wardCode || '290913';
    const targetPhone = customer?.phone || '0987654321';
    const targetAddress = customer?.address || 'Khu vực nội thành Bình Dương';

    try {
      logger.info(`Creating shipping order with Giao Hàng Nhanh for Order #${orderCode}...`);
      const packageWeight = order.items.reduce((sum, item) => sum + (item.product?.weight || 500) * item.quantity, 0);
      const ghnItems = order.items.map((item) => ({
        name: item.product?.name || 'Sản phẩm',
        sku: item.product?.sku || 'SKU',
        quantity: item.quantity,
      }));

      const ghnOrderCode = await ghnService.createShippingOrder({
        toName: customer?.name || 'Khách hàng',
        toPhone: targetPhone,
        toAddress: targetAddress,
        toDistrictId: targetDistrictId,
        toWardCode: targetWardCode,
        weight: Math.max(200, packageWeight),
        items: ghnItems,
      });

      await prisma.order.update({
        where: { id: order.id },
        data: {
          ghnOrderCode,
          status: OrderStatus.SHIPPED,
        },
      });

      logger.info(`GHN Order created successfully with code: ${ghnOrderCode}`);

      try {
        const io = getSocketServer();
        io.emit('order:status-changed', {
          orderId: order.id,
          orderCode: order.orderCode,
          newStatus: OrderStatus.SHIPPED,
          ghnOrderCode,
        });
      } catch (socketErr) {}
    } catch (ghnError) {
      logger.error('Failed to create GHN shipping order automatically:', ghnError);
    }

    return processedOrder;
  }

  /**
   * Retrieves list of Orders with pagination and filters.
   */
  async listOrders(query: QueryOrderInput) {
    const { page, limit, status, paymentMethod } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) {
      where.status = status as OrderStatus;
    }
    if (paymentMethod) {
      where.paymentMethod = paymentMethod as PaymentMethod;
    }

    const [total, orders] = await prisma.$transaction([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: { id: true, name: true, phone: true, address: true },
          },
          items: {
            include: { product: true, variant: true },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      orders,
    };
  }

  /**
   * Retrieves order by ID.
   */
  async getOrderById(id: string) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: {
          include: { product: true, variant: true },
        },
      },
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    return order;
  }

  /**
   * Updates order status manually with inventory rollback if needed.
   */
  async updateStatus(id: string, newStatus: OrderStatus) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: { product: { include: { shopeeItemMapping: true } } },
        },
        customer: true,
      },
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    if (order.status === newStatus) {
      return order;
    }

    const oldStatus = order.status;

    const statusTimestampPatch: any = {};
    if (newStatus === OrderStatus.SHIPPED) {
      statusTimestampPatch.shippedAt = new Date();
    } else if (newStatus === OrderStatus.COMPLETED) {
      statusTimestampPatch.completedAt = new Date();
      statusTimestampPatch.paymentStatus = PaymentStatus.PAID;
    } else if ((newStatus as string) === 'RETURNED') {
      statusTimestampPatch.returnedAt = new Date();
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: {
          status: newStatus,
          ...statusTimestampPatch,
        },
      });

      // If cancelling OR returning an order whose stock was already decremented
      const hadStockDecremented = ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'COMPLETED'].includes(oldStatus);
      const isRestoringStock =
        (newStatus === OrderStatus.CANCELLED || (newStatus as string) === 'RETURNED') &&
        hadStockDecremented;

      if (isRestoringStock) {
        const isReturned = (newStatus as string) === 'RETURNED';
        for (const item of order.items) {
          if ((item as any).variantId && (tx as any).productVariant?.update) {
            await (tx as any).productVariant.update({
              where: { id: (item as any).variantId },
              data: { stock: { increment: item.quantity } },
            });
          }

          const currentProd = await tx.product.findUnique({ where: { id: item.productId } });
          const prevStock = currentProd ? currentProd.stock : 0;
          const newStock = prevStock + item.quantity;

          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });

          if (tx.stockAuditLog?.create) {
            await tx.stockAuditLog.create({
              data: {
                productId: item.productId,
                ...((item as any).variantId ? { variantId: (item as any).variantId } : {}),
                orderId: order.id,
                changeQty: item.quantity,
                previousStock: prevStock,
                newStock,
                type: isReturned ? 'ORDER_RETURN_RESTORE' : 'ORDER_CANCEL_RESTORE',
                note: isReturned
                  ? `Hoàn trả tồn kho do khách bom/hoàn hàng đơn #${order.orderCode}`
                  : `Hoàn trả tồn kho do hủy đơn hàng #${order.orderCode}`,
              },
            });
          }

          if (item.product.shopeeItemMapping) {
            shopeeService.updateStock(item.product.shopeeItemMapping.shopeeItemId, newStock)
              .catch((err) => logger.error('Failed to sync restored stock to Shopee:', err));
          }
        }
      }

      return updated;
    });

    try {
      const io = getSocketServer();
      io.emit('order:status-changed', {
        orderId: order.id,
        orderCode: order.orderCode,
        newStatus,
      });
      io.emit('kpi:updated', { orderId: order.id });
    } catch (socketErr) {}

    try {
      if (newStatus === OrderStatus.COMPLETED) {
        await notificationService.createNotification({
          title: `Giao hàng thành công #${order.orderCode}`,
          message: `Đơn hàng #${order.orderCode} của khách ${order.customer.name} đã giao hoàn tất (${order.totalAmount.toLocaleString('vi-VN')}đ).`,
          category: 'shipping',
          link: '/orders',
        });
      } else if ((newStatus as string) === 'RETURNED') {
        await notificationService.createNotification({
          title: `Đơn hoàn hàng / Bom hàng #${order.orderCode}`,
          message: `Đơn #${order.orderCode} (${order.customer.name}) đã chuyển hoàn về kho. Tồn kho đã được cộng trả tự động.`,
          category: 'stock',
          link: '/orders',
        });
      }
    } catch {}

    return updatedOrder;
  }

  /**
   * Sends a payment reminder message (with VietQR code) into the customer's conversation
   * for orders still in PENDING_PAYMENT status.
   */
  async remindPayment(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true, items: { include: { product: true } } },
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw ApiError.badRequest('Chỉ có thể gửi nhắc thanh toán cho đơn đang chờ quét QR (PENDING_PAYMENT)');
    }

    let conversation = await prisma.conversation.findFirst({
      where: { customerId: order.customerId },
      orderBy: { lastActiveAt: 'desc' },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          customerId: order.customerId,
          hasOrder: true,
        },
      });
    }

    const totalFormatted = order.totalAmount.toLocaleString('vi-VN');
    const reminderContent =
      `Dạ shop gửi lời nhắc thanh toán cho đơn hàng #${order.orderCode} ạ:\n` +
      `• Tổng cần thanh toán: ${totalFormatted}đ\n` +
      `• Nội dung chuyển khoản: TDMU${order.orderCode} thanh toan\n` +
      `Bạn vui lòng quét mã VietQR trên tin nhắn để hệ thống giữ tồn kho và giao hàng sớm nhất nhé!`;

    const msg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderType: 'STAFF',
        content: reminderContent,
        messageType: 'QR_CODE',
        fbMessageId: `remind_qr_${order.orderCode}_${Date.now()}`,
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessage: reminderContent,
        lastActiveAt: new Date(),
      },
    });

    try {
      const io = getSocketServer();
      io.emit('chat:new-message', {
        customerId: order.customerId,
        customerName: order.customer.name,
        conversationId: conversation.id,
        message: msg,
      });
    } catch {}

    return {
      orderId: order.id,
      orderCode: order.orderCode,
      conversationId: conversation.id,
      message: msg,
    };
  }
}
