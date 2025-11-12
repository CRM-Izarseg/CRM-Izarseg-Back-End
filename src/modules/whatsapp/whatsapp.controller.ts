import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('whatsapp')
@UseGuards(JwtAuthGuard)
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Post('conversas')
  createConversa(@Body() data: any) {
    return this.whatsappService.createConversa(data);
  }

  @Get('conversas')
  findConversas(@Query('clienteId') clienteId?: string, @Query('status') status?: string) {
    return this.whatsappService.findConversas({ clienteId, status });
  }

  @Get('conversas/:id')
  findOneConversa(@Param('id') id: string) {
    return this.whatsappService.findOneConversa(id);
  }

  @Post('mensagens')
  createMensagem(@Body() data: any) {
    return this.whatsappService.createMensagem(data);
  }

  @Get('conversas/:id/mensagens')
  findMensagens(@Param('id') id: string) {
    return this.whatsappService.findMensagens(id);
  }
}
