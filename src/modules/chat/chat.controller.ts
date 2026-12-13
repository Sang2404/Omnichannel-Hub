import { Request, Response, NextFunction } from 'express';
import { ChatService } from './chat.service';
import { AiOrderParserService } from './ai-parser.service';
import { successResponse } from '../../shared/utils/api-response';

const chatService = new ChatService();
const aiOrderParser = new AiOrderParserService();

export class ChatController {
  async listConversations(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await chatService.listConversations(req.query as any);
      successResponse({
        res,
        message: 'Conversations retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const messages = await chatService.getMessages(req.params.conversationId);
      successResponse({
        res,
        message: 'Messages retrieved successfully',
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  }

  async send(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const message = await chatService.sendStaffMessage(req.body);
      successResponse({
        res,
        statusCode: 201,
        message: 'Message sent successfully',
        data: message,
      });
    } catch (error) {
      next(error);
    }
  }

  async aiParseOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { text, conversationId } = req.body;
      let result;
      if (conversationId) {
        result = await aiOrderParser.parseFromConversation(conversationId);
      } else {
        result = await aiOrderParser.parseMessage(text || '');
      }
      successResponse({
        res,
        message: 'AI Order Parsing completed successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAutoOrderSetting(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const enabled = await chatService.getAutoOrderSetting();
      successResponse({
        res,
        message: 'Auto order closing setting retrieved',
        data: { autoOrderClosing: enabled },
      });
    } catch (error) {
      next(error);
    }
  }

  async updateAutoOrderSetting(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { enabled } = req.body;
      const updated = await chatService.setAutoOrderSetting(Boolean(enabled));
      successResponse({
        res,
        message: `Auto order closing setting updated to ${updated ? 'ENABLED' : 'DISABLED'}`,
        data: { autoOrderClosing: updated },
      });
    } catch (error) {
      next(error);
    }
  }

  async simulateMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, phone, text, channel, postTitle } = req.body;
      if (!text || typeof text !== 'string') {
        res.status(400).json({ success: false, message: 'Message text is required' });
        return;
      }

      const result = await chatService.simulateCustomerMessage({
        name,
        phone,
        text,
        channel,
        postTitle,
      });
      successResponse({
        res,
        statusCode: 201,
        message: 'Simulator message processed successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async toggleHideMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { isHidden } = req.body;
      const updated = await chatService.toggleHideMessage(
        req.params.messageId,
        Boolean(isHidden)
      );
      successResponse({
        res,
        message: isHidden ? 'Comment hidden successfully' : 'Comment restored successfully',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await chatService.markConversationRead(req.params.conversationId);
      successResponse({
        res,
        message: 'Conversation marked as read',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
}
