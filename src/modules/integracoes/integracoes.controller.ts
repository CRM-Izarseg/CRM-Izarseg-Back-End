import { Controller, Post, Body } from '@nestjs/common';
import { IntegracoesService } from './integracoes.service';
import { Public } from '../auth/decorators/public.decorator';

@Controller('integracoes/n8n')
export class IntegracoesController {
  constructor(private readonly integracoesService: IntegracoesService) {}

  @Public()
  @Post('alert-expiration/result')
  async handleAlertExpirationResult(@Body() data: any) {
    return this.integracoesService.handleAlertExpirationResult(data);
  }

  @Public()
  @Post('whatsapp-message')
  async handleWhatsappMessage(@Body() data: any) {
    return this.integracoesService.handleWhatsappMessage(data);
  }
}
