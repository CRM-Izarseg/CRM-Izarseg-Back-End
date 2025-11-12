import { Module } from '@nestjs/common';
import { IntegracoesController } from './integracoes.controller';
import { IntegracoesService } from './integracoes.service';
import { AlertasModule } from '../alertas/alertas.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { ClientesModule } from '../clientes/clientes.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [AlertasModule, WhatsappModule, ClientesModule, NotificationsModule],
  controllers: [IntegracoesController],
  providers: [IntegracoesService],
})
export class IntegracoesModule {}
