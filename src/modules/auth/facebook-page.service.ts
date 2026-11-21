import axios from 'axios';
import { prisma } from '../../config/database';
import { logger } from '../../shared/utils/logger';
import { ApiError } from '../../shared/utils/api-error';

export interface FacebookPageItem {
  id: string;
  name: string;
  access_token: string;
  category?: string;
}

export class FacebookPageService {
  /**
   * Fetches the list of Facebook Fanpages that the user manages via their User Access Token.
   * If a test/demo token is supplied, returns simulated fanpages scoped to the logged-in user's shop.
   */
  async fetchAvailablePages(userAccessToken: string, userId?: string): Promise<FacebookPageItem[]> {
    if (!userAccessToken || userAccessToken.trim() === '') {
      throw ApiError.badRequest('User Access Token is required');
    }

    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, shopName: true },
      });
    }

    // Support Demo / Simulation Mode for Academic Presentations
    if (userAccessToken.startsWith('mock_') || userAccessToken === 'demo_token') {
      logger.info(`Simulating Facebook Pages for Presentation Demo (user: ${user?.email || 'unauthenticated'})`);
      
      const allMockPages = [
        {
          id: '109823471829301',
          name: 'OmniHub Official Store (Bình Dương)',
          access_token: 'EAA_MOCK_TOKEN_OFFICIAL_STORE_109823471829301',
          category: 'Retail Company',
          allowedEmails: ['skillsanh@gmail.com', 'sinfour503@gmail.com'],
          shopKeywords: ['omnihub', 'bình dương'],
        },
        {
          id: '204918273619283',
          name: 'Thời Trang Công Nghệ Số TDMU',
          access_token: 'EAA_MOCK_TOKEN_TDMU_FASHION_204918273619283',
          category: 'Apparel & Clothing',
          allowedEmails: ['nhat.tdmu@commerce.vn'],
          shopKeywords: ['tdmu', 'thời trang'],
        },
      ];

      // Multi-tenant isolation: Scoped only to the user's shop/account
      if (user) {
        const userEmail = user.email.toLowerCase();
        const userShop = (user.shopName || '').toLowerCase();

        const filtered = allMockPages.filter((page) => {
          if (page.allowedEmails.map((e) => e.toLowerCase()).includes(userEmail)) {
            return true;
          }
          if (userShop && page.shopKeywords.some((keyword) => userShop.includes(keyword))) {
            return true;
          }
          return false;
        });

        if (filtered.length > 0) {
          return filtered.map(({ id, name, access_token, category }) => ({
            id,
            name,
            access_token,
            category,
          }));
        }
      }

      return allMockPages.map(({ id, name, access_token, category }) => ({
        id,
        name,
        access_token,
        category,
      }));
    }

    try {
      const response = await axios.get('https://graph.facebook.com/v18.0/me/accounts', {
        params: {
          access_token: userAccessToken,
          fields: 'id,name,access_token,category',
        },
      });

      const pages: FacebookPageItem[] = response.data?.data || [];
      return pages;
    } catch (error: any) {
      logger.error('Failed to fetch Facebook pages from Meta API:', error.response?.data || error.message);
      throw ApiError.badRequest(
        error.response?.data?.error?.message || 'Không thể lấy danh sách Fanpage từ Facebook. Vui lòng kiểm tra Token!'
      );
    }
  }

  /**
   * Links a selected Facebook Page to the current Shop Owner (Admin) and shop staff in the database.
   */
  async selectAndConnectPage(
    userId: string,
    page: { id: string; name: string; accessToken: string }
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const payload = {
      fbPageId: page.id,
      fbPageName: page.name,
      fbPageAccessToken: page.accessToken,
      fbConnectedAt: new Date(),
    };

    if (user.shopName) {
      // Connect across entire shop so staff and admin share the persistent connection
      await prisma.user.updateMany({
        where: { shopName: user.shopName },
        data: payload,
      });
    } else {
      await prisma.user.update({
        where: { id: userId },
        data: payload,
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        shopName: true,
        fbPageId: true,
        fbPageName: true,
        fbConnectedAt: true,
      },
    });

    logger.info(`Shop ${user.shopName || user.email} successfully linked Facebook Page: ${page.name} (${page.id})`);
    return updatedUser;
  }

  /**
   * Retrieves the current Facebook Page connection status for the logged-in user or shop.
   */
  async getPageConnectionStatus(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        shopName: true,
        fbPageId: true,
        fbPageName: true,
        fbConnectedAt: true,
      },
    });

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    let fbPageId = user.fbPageId;
    let fbPageName = user.fbPageName;
    let fbConnectedAt = user.fbConnectedAt;

    // Fallback: If staff has not yet synced, inherit connection from Shop Admin
    if (!fbPageId && user.shopName) {
      const shopOwner = await prisma.user.findFirst({
        where: {
          shopName: user.shopName,
          role: 'ADMIN',
          fbPageId: { not: null },
        },
        select: {
          fbPageId: true,
          fbPageName: true,
          fbConnectedAt: true,
          fbPageAccessToken: true,
        },
      });

      if (shopOwner && shopOwner.fbPageId) {
        fbPageId = shopOwner.fbPageId;
        fbPageName = shopOwner.fbPageName;
        fbConnectedAt = shopOwner.fbConnectedAt;

        // Persist sync to staff user record
        await prisma.user.update({
          where: { id: userId },
          data: {
            fbPageId: shopOwner.fbPageId,
            fbPageName: shopOwner.fbPageName,
            fbPageAccessToken: shopOwner.fbPageAccessToken,
            fbConnectedAt: shopOwner.fbConnectedAt,
          },
        });
      }
    }

    const isConnected = Boolean(fbPageId && fbPageName);

    return {
      isConnected,
      page: isConnected
        ? {
            id: fbPageId,
            name: fbPageName,
            connectedAt: fbConnectedAt,
            verified: true,
          }
        : null,
    };
  }

  /**
   * Disconnects the active Facebook Page from the Shop account.
   */
  async disconnectPage(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (user.shopName) {
      await prisma.user.updateMany({
        where: { shopName: user.shopName },
        data: {
          fbPageId: null,
          fbPageName: null,
          fbPageAccessToken: null,
          fbConnectedAt: null,
        },
      });
    } else {
      await prisma.user.update({
        where: { id: userId },
        data: {
          fbPageId: null,
          fbPageName: null,
          fbPageAccessToken: null,
          fbConnectedAt: null,
        },
      });
    }

    logger.info(`Shop ${user.shopName || user.email} disconnected Facebook Page.`);
    return { success: true, message: 'Đã hủy kết nối Fanpage Facebook thành công.' };
  }
}
