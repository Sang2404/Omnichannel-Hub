import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { getSocketServer } from '../../config/socket';
import { logger } from '../../shared/utils/logger';
import { OrderChannel, OrderStatus } from '@prisma/client';

const router = Router();

/**
 * POST /webhooks/shopee
 * Shopee Open API Webhook endpoint.
 * Listens for platform events like ORDER_STATUS_TOGGLE.
 */
router.post('/', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const payload = req.body;
    logger.info(`Received Shopee Webhook. Event Code: ${payload.code}`);

    // Check if the event type corresponds to a new order placement or status change
    if (payload.code === 1 || payload.event_type === 'ORDER_STATUS_TOGGLE') {
      const data = payload.data;
      const shopeeOrderId = data?.ordersn || data?.shopee_order_id || `SHP_${Date.now()}`;
      const items = data?.items || []; // Array of { item_id, quantity }

      logger.info(`Shopee Order placed/updated: ${shopeeOrderId}. Items count: ${items.length}`);

      // Transactionally deduct local stock and record the Order for mapped products
      await prisma.$transaction(async (tx) => {
        // Prevent duplicate processing of the same Shopee order SN
        const existingOrder = await tx.order.findUnique({
          where: { shopeeOrderId },
        });
        if (existingOrder) {
          logger.info(`Shopee order ${shopeeOrderId} has already been recorded. Skipping duplicate.`);
          return;
        }

        // Get or create customer representing the Shopee buyer
        const buyerName = data?.buyer_username || data?.buyer_name || 'Khách hàng Shopee';
        let shopeeCustomer = await tx.customer.findFirst({
          where: { name: buyerName },
        });

        if (!shopeeCustomer) {
          shopeeCustomer = await tx.customer.create({
            data: {
              name: buyerName,
              phone: data?.recipient_address?.phone || '0988888888',
              address: data?.recipient_address?.full_address || 'Địa chỉ đơn Shopee Sandbox',
              districtId: 1544,
              wardCode: '290913',
              customTag: 'ORDERED',
            },
          });
        }

        let totalAmount = 0;
        const orderItemsData: Array<{ productId: string; quantity: number; price: number }> = [];

        for (const item of items) {
          const shopeeItemId = BigInt(item.item_id || item.shopee_item_id);
          const quantity = parseInt(item.quantity || 1, 10);

          // Find the internal product using mapping
          const mapping = await tx.shopeeProductMapping.findUnique({
            where: { shopeeItemId },
            include: { product: true },
          });

          if (mapping) {
            const itemPrice = item.price || mapping.shopeePrice || mapping.product.price;
            totalAmount += itemPrice * quantity;
            orderItemsData.push({
              productId: mapping.productId,
              quantity,
              price: itemPrice,
            });

            // Update local stock
            const updatedProduct = await tx.product.update({
              where: { id: mapping.productId },
              data: {
                stock: {
                  decrement: quantity,
                },
              },
            });

            logger.info(
              `Deducted local stock for product SKU: ${mapping.product.sku} (Shopee Item: ${shopeeItemId.toString()}) by quantity: ${quantity}. New stock: ${updatedProduct.stock}`
            );

            // Broadcast real-time stock and alerts via Socket.io
            try {
              const io = getSocketServer();
              io.emit('stock:synced', {
                productId: mapping.productId,
                shopeeItemId: shopeeItemId.toString(),
                newStock: updatedProduct.stock,
              });

              if (updatedProduct.stock <= 5) {
                io.emit('inventory:alert', {
                  id: updatedProduct.id,
                  sku: updatedProduct.sku,
                  name: updatedProduct.name,
                  currentStock: updatedProduct.stock,
                  status: 'critical',
                });
              }
            } catch (socketErr) {
              // Non-blocking socket error bypass
            }
          } else {
            logger.warn(`No local product mapping found for Shopee Item ID: ${shopeeItemId.toString()}`);
          }
        }

        // If items were mapped, create the Order record in database
        if (orderItemsData.length > 0) {
          const shippingFee = data?.shipping_fee ? parseFloat(data.shipping_fee) : 0;
          const newOrder = await tx.order.create({
            data: {
              channel: OrderChannel.SHOPEE,
              customerId: shopeeCustomer.id,
              status: OrderStatus.PAID,
              shopeeOrderId,
              totalAmount: totalAmount + shippingFee,
              shippingFee,
              items: {
                create: orderItemsData,
              },
            },
          });

          logger.info(`Successfully recorded Shopee Order #${newOrder.orderCode} (SN: ${shopeeOrderId}) in Database.`);

          // Broadcast real-time order and KPI update via Socket.io
          try {
            const io = getSocketServer();
            io.emit('order:status-changed', {
              orderId: newOrder.id,
              orderCode: newOrder.orderCode,
              newStatus: OrderStatus.PAID,
              channel: OrderChannel.SHOPEE,
              shopeeOrderId,
            });

            io.emit('kpi:updated', {
              revenueIncrement: totalAmount,
              orderId: newOrder.id,
            });
          } catch (socketErr) {}

          // Create persistent notification
          try {
            await tx.notification.create({
              data: {
                title: `Đơn hàng Shopee mới #${newOrder.orderCode}`,
                message: `Đơn hàng Shopee ${shopeeOrderId} (${totalAmount.toLocaleString('vi-VN')}đ) đã được đồng bộ và trừ kho tự động.`,
                category: 'order',
                link: '/orders',
                isRead: false,
              },
            });
          } catch (notifErr) {}
        }
      });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    logger.error('Error processing Shopee webhook:', error);
    next(error);
  }
});

export default router;
