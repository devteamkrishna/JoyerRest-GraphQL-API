import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  async handleSupabaseWebhook(
    headers: Record<string, string>,
    body: any,
  ) {
    this.logger.log('Received Supabase webhook');
    this.logger.debug('Headers:', headers);
    this.logger.debug('Body:', body);

    // Verify webhook signature if needed
    // Note: For signature verification, you may need to configure raw body parsing
    // const signature = headers['x-supabase-signature'];
    // if (!this.verifySignature(rawBody, signature)) {
    //   throw new UnauthorizedException('Invalid signature');
    // }

    // Process webhook based on event type
    const eventType = headers['x-supabase-event-type'] || body.type;
    
    switch (eventType) {
      case 'INSERT':
      case 'UPDATE':
      case 'DELETE':
        this.logger.log(`Processing ${eventType} event`);
        // Handle database events
        break;
      default:
        this.logger.log(`Processing ${eventType} event`);
    }

    return {
      statusCode: 200,
      eventType,
      timestamp: new Date().toISOString(),
    };
  }

  async handleGenericWebhook(
    headers: Record<string, string>,
    body: any,
  ) {
    this.logger.log('Received generic webhook');
    this.logger.debug('Headers:', headers);
    this.logger.debug('Body:', body);

    return {
      statusCode: 200,
      received: true,
      timestamp: new Date().toISOString(),
    };
  }
}

