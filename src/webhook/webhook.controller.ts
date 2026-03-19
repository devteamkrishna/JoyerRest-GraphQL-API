import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WebhookService } from './webhook.service';

@Controller('webhooks')
export class WebhookController {
  constructor(private webhookService: WebhookService) {}

  @Post('supabase')
  @HttpCode(HttpStatus.OK)
  async handleSupabaseWebhook(
    @Headers() headers: Record<string, string>,
    @Body() body: any,
  ) {
    return this.webhookService.handleSupabaseWebhook(headers, body);
  }

  @Post('generic')
  @HttpCode(HttpStatus.OK)
  async handleGenericWebhook(
    @Headers() headers: Record<string, string>,
    @Body() body: any,
  ) {
    return this.webhookService.handleGenericWebhook(headers, body);
  }
}

