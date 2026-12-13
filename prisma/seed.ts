import { PrismaClient, Role, OrderChannel, OrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing database records (order of deletion matters to avoid foreign key violations)
  await prisma.notification.deleteMany();
  await prisma.stockAuditLog.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.shopeeProductMapping.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create Users (Super Admin, Shop Owner, Staff)
  const salt = await bcrypt.genSalt(10);
  const superAdminPassword = await bcrypt.hash('admin123', salt);
  const adminPassword = await bcrypt.hash('admin123', salt);
  const staffPassword = await bcrypt.hash('staff123', salt);

  const superAdmin = await prisma.user.create({
    data: {
      email: 'admin@omnichannel.vn',
      password: superAdminPassword,
      name: 'Quản Trị Viên Hệ Thống',
      role: Role.SUPER_ADMIN,
      shopName: 'Hệ Thống Omnichannel Hub',
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: 'skillsanh@gmail.com',
      password: adminPassword,
      name: 'Huỳnh Văn Sang (Chủ Shop)',
      role: Role.ADMIN,
      shopName: 'OmniHub Official Store',
      fbPageId: '109823471829301',
      fbPageName: 'OmniHub Official Store (Bình Dương)',
      fbPageAccessToken: 'EAA_MOCK_TOKEN_OFFICIAL_STORE_109823471829301',
      fbConnectedAt: new Date(),
    },
  });

  const staff = await prisma.user.create({
    data: {
      email: 'sinfour503@gmail.com',
      password: staffPassword,
      name: 'Nhân Viên Bán Hàng',
      role: Role.STAFF,
      shopName: 'OmniHub Official Store',
      fbPageId: '109823471829301',
      fbPageName: 'OmniHub Official Store (Bình Dương)',
      fbPageAccessToken: 'EAA_MOCK_TOKEN_OFFICIAL_STORE_109823471829301',
      fbConnectedAt: new Date(),
    },
  });

  console.log(`Created users: Super Admin (${superAdmin.email}), Shop Owner (${admin.email}), Staff (${staff.email})`);

  // 3. Create Products with Cost Price, Image, and Variants
  const product1 = await prisma.product.create({
    data: {
      sku: 'PROD-JEANS-001',
      name: 'Quần Jeans Slimfit Nam',
      description: 'Quần jeans chất bò co giãn dáng ôm trẻ trung',
      imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=300&q=80',
      price: 250000,
      costPrice: 140000,
      stock: 120,
      weight: 600,
      variants: {
        create: [
          { sku: 'PROD-JEANS-001-M-BLUE', size: 'M', color: 'Xanh Đậm', price: 250000, costPrice: 140000, stock: 40 },
          { sku: 'PROD-JEANS-001-L-BLUE', size: 'L', color: 'Xanh Đậm', price: 250000, costPrice: 140000, stock: 50 },
          { sku: 'PROD-JEANS-001-XL-BLACK', size: 'XL', color: 'Đen', price: 260000, costPrice: 145000, stock: 30 },
        ],
      },
    },
  });

  const product2 = await prisma.product.create({
    data: {
      sku: 'PROD-TSHIRT-002',
      name: 'Áo T-Shirt Cotton Unisex',
      description: 'Áo thun cotton 100% thoáng mát, co giãn tốt',
      imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&q=80',
      price: 150000,
      costPrice: 80000,
      stock: 250,
      weight: 300,
      variants: {
        create: [
          { sku: 'PROD-TSHIRT-002-M-WHITE', size: 'M', color: 'Trắng', price: 150000, costPrice: 80000, stock: 100 },
          { sku: 'PROD-TSHIRT-002-L-BLACK', size: 'L', color: 'Đen', price: 150000, costPrice: 80000, stock: 100 },
          { sku: 'PROD-TSHIRT-002-XL-NAVY', size: 'XL', color: 'Xanh Navy', price: 150000, costPrice: 80000, stock: 50 },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      sku: 'PROD-JACKET-003',
      name: 'Áo Khoác Gió Chống Nước',
      description: 'Áo khoác gió 2 lớp cản gió chống nước nhẹ',
      imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=300&q=80',
      price: 450000,
      costPrice: 260000,
      stock: 45,
      weight: 500,
      variants: {
        create: [
          { sku: 'PROD-JACKET-003-L-BLACK', size: 'L', color: 'Đen', price: 450000, costPrice: 260000, stock: 25 },
          { sku: 'PROD-JACKET-003-XL-GRAY', size: 'XL', color: 'Xám Ghi', price: 450000, costPrice: 260000, stock: 20 },
        ],
      },
    },
  });

  console.log('Created products');

  // 4. Create Shopee Product Mappings
  await prisma.shopeeProductMapping.create({
    data: {
      productId: product1.id,
      shopeeItemId: BigInt(22134567890),
      shopeePrice: 280000, // Cấu hình giá bán cao hơn trên Shopee
    },
  });

  await prisma.shopeeProductMapping.create({
    data: {
      productId: product2.id,
      shopeeItemId: BigInt(22134567891),
      shopeePrice: 170000,
    },
  });

  console.log('Created Shopee product mappings');

  // 5. Create Customers
  const customer1 = await prisma.customer.create({
    data: {
      name: 'Trần Đại Nghĩa',
      phone: '0988776655',
      address: '123 Lê Duẩn, Hoàn Kiếm, Hà Nội',
      districtId: 1482,
      wardCode: '1A0107',
      fbUserId: 'fb_user_123',
      customTag: 'VIP',
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      name: 'Nguyễn Thanh Liêm',
      phone: '0977112233',
      address: '55 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. HCM',
      districtId: 1442,
      wardCode: '20106',
      customTag: 'LOYAL',
    },
  });

  const customer3 = await prisma.customer.create({
    data: {
      name: 'Huỳnh Văn Khá',
      phone: '0933888999',
      address: '99 Đại lộ Bình Dương, P. Phú Hòa, TP. Thủ Dầu Một',
      districtId: 1544,
      wardCode: '290913',
      customTag: 'ORDERED',
    },
  });

  console.log('Created customers: Trần Đại Nghĩa, Nguyễn Thanh Liêm, Huỳnh Văn Khá');

  // 6. Create Orders & Order Items
  await prisma.order.create({
    data: {
      channel: OrderChannel.FACEBOOK,
      customerId: customer1.id,
      status: OrderStatus.PAID,
      totalAmount: 400000,
      shippingFee: 30000,
      payosPaymentId: 'payos_tx_001',
      ghnOrderCode: 'GHN_SHP_999901',
      items: {
        create: [
          {
            productId: product1.id,
            quantity: 1,
            price: 250000,
          },
          {
            productId: product2.id,
            quantity: 1,
            price: 150000,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      channel: OrderChannel.SHOPEE,
      customerId: customer2.id,
      status: OrderStatus.COMPLETED,
      totalAmount: 170000,
      shippingFee: 35000,
      shopeeOrderId: 'SHP_ORD_777702',
      items: {
        create: [
          {
            productId: product2.id,
            quantity: 1,
            price: 170000, // Giá Shopee Mapping
          },
        ],
      },
    },
  });

  console.log('Created orders');

  // 7. Create Conversations & Messages across Omnichannel Sources
  const conversation = await prisma.conversation.create({
    data: {
      customerId: customer1.id,
      channel: 'FB_MESSENGER',
      hasOrder: true,
      unreadCount: 0,
      lastMessage: 'Đơn của bạn đã được thanh toán qua QR thành công. Shop đang chuẩn bị gửi hàng cho bạn nhé!',
      lastActiveAt: new Date(),
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderType: 'CUSTOMER',
      content: 'Chào shop, mình muốn mua cái quần Jeans Slimfit và áo T-shirt',
      fbMessageId: 'mid.fb_message_001',
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderType: 'STAFF',
      content: 'Dạ shop chào bạn! Bạn cho shop xin sđt và địa chỉ để shop lên đơn cho mình nhé.',
      fbMessageId: 'mid.fb_message_002',
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderType: 'CUSTOMER',
      content: 'Sđt mình là 0988776655, địa chỉ 123 Lê Duẩn, Hoàn Kiếm, Hà Nội ạ',
      fbMessageId: 'mid.fb_message_003',
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderType: 'STAFF',
      content: 'Đơn của bạn đã được thanh toán qua QR thành công. Shop đang chuẩn bị gửi hàng cho bạn nhé!',
      fbMessageId: 'mid.fb_message_004',
    },
  });

  const liveConv = await prisma.conversation.create({
    data: {
      customerId: customer3.id,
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
      fbMessageId: 'mid.fb_live_comment_001',
    },
  });

  const shopeeConv = await prisma.conversation.create({
    data: {
      customerId: customer2.id,
      channel: 'SHOPEE_CHAT',
      unreadCount: 1,
      hasOrder: true,
      lastMessage: 'Shop ơi mẫu áo T-Shirt Cotton màu trắng còn size M giao hỏa tốc HCM không ạ?',
      lastActiveAt: new Date(),
    },
  });

  await prisma.message.create({
    data: {
      conversationId: shopeeConv.id,
      senderType: 'CUSTOMER',
      content: 'Shop ơi mẫu áo T-Shirt Cotton màu trắng còn size M giao hỏa tốc HCM không ạ?',
      fbMessageId: 'mid.shopee_chat_001',
    },
  });

  console.log('Created conversation history');
  console.log('🌱 Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
