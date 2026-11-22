/**
 * scripts/rename-customers-to-top3.js
 * Cập nhật toàn bộ khách hàng trong cơ sở dữ liệu về đúng 3 tên chuẩn theo yêu cầu:
 * 1. Trần Đại Nghĩa (VIP)
 * 2. Nguyễn Thanh Liêm (Khách Thân Thiết)
 * 3. Huỳnh Văn Khá (Khách Đã Mua)
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('🔄 Bắt đầu chuyển đổi dữ liệu khách hàng...');

  // 1. Cập nhật Customer 1: Trần Đại Nghĩa
  const cust1 = await prisma.customer.update({
    where: { id: '4466c1fe-0f4e-4171-89db-15132eeb2708' },
    data: {
      name: 'Trần Đại Nghĩa',
      phone: '0988776655',
      address: '123 Lê Duẩn, Hoàn Kiếm, Hà Nội',
      districtId: 1482,
      wardCode: '1A0107',
      customTag: 'VIP',
    },
  });
  console.log('✅ Cập nhật Khách 1:', cust1.name);

  // 2. Cập nhật Customer 2: Nguyễn Thanh Liêm
  const cust2 = await prisma.customer.update({
    where: { id: 'a554fcf1-a14f-4e27-810f-24a834650da8' },
    data: {
      name: 'Nguyễn Thanh Liêm',
      phone: '0977112233',
      address: '55 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. HCM',
      districtId: 1442,
      wardCode: '20106',
      customTag: 'LOYAL',
    },
  });
  console.log('✅ Cập nhật Khách 2:', cust2.name);

  // 3. Cập nhật Customer 3: Huỳnh Văn Khá
  const cust3 = await prisma.customer.update({
    where: { id: 'f3caa551-4cfe-439f-82c7-d65ee36ec1e5' },
    data: {
      name: 'Huỳnh Văn Khá',
      phone: '0933888999',
      address: '99 Đại lộ Bình Dương, P. Phú Hòa, TP. Thủ Dầu Một',
      districtId: 1544,
      wardCode: '290913',
      customTag: 'ORDERED',
    },
  });
  console.log('✅ Cập nhật Khách 3:', cust3.name);

  // 4. Chuyển các đơn hàng của khách cũ sang 3 khách chính
  // Đơn của Nguyễn Văn An -> Trần Đại Nghĩa
  await prisma.order.updateMany({
    where: { customerId: '33e334de-8be0-4567-920b-eda5fbfa165a' },
    data: { customerId: cust1.id },
  });

  // Đơn của Trần Mai Anh -> Nguyễn Thanh Liêm
  await prisma.order.updateMany({
    where: { customerId: 'fda0b5c6-25b3-486b-ad62-92ca370d3f37' },
    data: { customerId: cust2.id },
  });

  // Đơn của Vũ Hải Đăng -> Huỳnh Văn Khá
  await prisma.order.updateMany({
    where: { customerId: '7dff875b-a2ec-4298-a8e2-1a9c6786d6c3' },
    data: { customerId: cust3.id },
  });

  // 5. Dọn dẹp hội thoại dư thừa
  await prisma.message.deleteMany({
    where: {
      conversationId: {
        in: [
          '98147d3c-e8d4-4ca2-a00c-a30852248bcd',
          '27006203-c88c-4565-989b-a3597892a196',
        ],
      },
    },
  });

  await prisma.conversation.deleteMany({
    where: {
      id: {
        in: [
          '98147d3c-e8d4-4ca2-a00c-a30852248bcd',
          '27006203-c88c-4565-989b-a3597892a196',
        ],
      },
    },
  });

  // Xóa 3 bản ghi khách thừa
  await prisma.customer.deleteMany({
    where: {
      id: {
        in: [
          '7dff875b-a2ec-4298-a8e2-1a9c6786d6c3',
          'fda0b5c6-25b3-486b-ad62-92ca370d3f37',
          '33e334de-8be0-4567-920b-eda5fbfa165a',
        ],
      },
    },
  });

  console.log('✅ Đã gộp và xóa các tài khoản khách rác/test cũ.');

  const remaining = await prisma.customer.findMany({
    select: { id: true, name: true, phone: true, address: true, customTag: true },
  });

  console.log('\n📋 DANH SÁCH KHÁCH HÀNG HIỆN TẠI (CHÍNH XÁC 3 KHÁCH):');
  console.table(remaining);

  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('Lỗi:', err);
  process.exit(1);
});
