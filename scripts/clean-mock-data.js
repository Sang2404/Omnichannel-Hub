const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function cleanData() {
  console.log('1. Cleaning customer names & addresses...');
  const customerUpdates = [
    { from: 'Nguyễn Văn Kiểm Toán', to: 'Nguyễn Hoàng Nam', addr: '123 Lê Duẩn, Hoàn Kiếm, Hà Nội' },
    { from: 'Khách Test Mới', to: 'Phạm Thu Hương', addr: '55 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. HCM' },
    { from: 'Khách Test Tự Động', to: 'Lê Minh Trí', addr: '99 Đại lộ Bình Dương, P. Phú Hòa, TP. Thủ Dầu Một' },
    { from: 'Test Audit', to: 'Vũ Hải Đăng', addr: '123 Bình Dương, P. Chánh Nghĩa, TP. Thủ Dầu Một' },
    { from: 'Trần Thị B', to: 'Trần Mai Anh', addr: '456 Cách Mạng Tháng 8, P. Hiệp Thành, TP. Thủ Dầu Một' },
    { from: 'Nguyễn Văn A', to: 'Nguyễn Văn An', addr: '123 Đường 30/4, P. Phú Hòa, TP. Thủ Dầu Một' },
  ];

  for (const c of customerUpdates) {
    const cust = await prisma.customer.findFirst({ where: { name: c.from } });
    if (cust) {
      await prisma.customer.update({
        where: { id: cust.id },
        data: { name: c.to, address: c.addr }
      });
      console.log(`Updated customer: ${c.from} -> ${c.to}`);
    }
  }

  console.log('2. Cleaning auto-bot messages...');
  const messages = await prisma.message.findMany({
    where: { content: { contains: 'Auto-Bot' } }
  });

  for (const m of messages) {
    let cleanContent = m.content
      .replace(/🤖\s*\[OmniHub Auto-Bot\]\s*Dạ shop đã tự động chốt đơn thành công cho bạn\s*(#\d+)!/gi, 'Dạ shop đã xác nhận lên đơn hàng $1 cho mình rồi ạ:')
      .replace(/🤖\s*\[OmniHub Auto-Bot\]/gi, '')
      .replace(/📦\s*Sản phẩm:/gi, '• Sản phẩm:')
      .replace(/💰\s*Tổng thanh toán:/gi, '• Tổng thanh toán:')
      .replace(/📍\s*Giao về:/gi, '• Địa chỉ nhận hàng:')
      .replace(/\(Giao hàng mới trả tiền - Ship COD\)/gi, '(Thanh toán khi nhận hàng - COD)')
      .replace(/Shop đang tiến hành chuẩn bị hàng để giao sớm nhất cho bạn nhé!/gi, 'Shop đang tiến hành chuẩn bị hàng và sẽ bàn giao đơn vị vận chuyển sớm nhất cho bạn nhé. Cảm ơn bạn đã ủng hộ shop ạ!')
      .trim();

    await prisma.message.update({
      where: { id: m.id },
      data: { content: cleanContent }
    });
    console.log(`Cleaned message id: ${m.id}`);
  }

  console.log('3. Cleaning conversation lastMessages...');
  const convs = await prisma.conversation.findMany({
    where: { lastMessage: { contains: 'Auto-Bot' } }
  });

  for (const c of convs) {
    let cleanLast = c.lastMessage
      .replace(/🤖\s*\[OmniHub Auto-Bot\]\s*Dạ shop đã tự động chốt đơn thành công cho bạn\s*(#\d+)!/gi, 'Dạ shop đã xác nhận lên đơn hàng $1 cho mình rồi ạ!')
      .replace(/🤖\s*\[OmniHub Auto-Bot\]\s*/gi, '')
      .trim();

    await prisma.conversation.update({
      where: { id: c.id },
      data: { lastMessage: cleanLast }
    });
    console.log(`Cleaned conversation id: ${c.id}`);
  }

  console.log('All mock data cleaned successfully!');
}

cleanData()
  .then(() => prisma.$disconnect())
  .catch((err) => {
    console.error(err);
    prisma.$disconnect();
    process.exit(1);
  });
