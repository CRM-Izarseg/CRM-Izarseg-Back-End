import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AlertasService } from '../alertas/alertas.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { ClientesService } from '../clientes/clientes.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Injectable()
export class IntegracoesService {
  constructor(
    private prisma: PrismaService,
    private alertasService: AlertasService,
    private whatsappService: WhatsappService,
    private clientesService: ClientesService,
    private notificationsGateway: NotificationsGateway,
  ) {}

  // Handle n8n callback after alert expiration
  async handleAlertExpirationResult(data: any) {
    const { alertaId, success, messageId, error } = data;

    if (success) {
      await this.alertasService.updateStatus(alertaId, 'DISPARADO');

      // Create WhatsApp message record if messageId provided
      if (messageId && data.conversaId) {
        await this.whatsappService.createMensagem({
          conversaId: data.conversaId,
          alertaId,
          direction: 'OUT',
          texto: data.messageText || '',
          externalMessageId: messageId,
          rawPayload: data,
        });
      }

      return { success: true };
    } else {
      await this.alertasService.updateStatus(alertaId, 'ERRO');
      console.error(`Alert ${alertaId} failed:`, error);
      return { success: false, error };
    }
  }

  // Handle incoming WhatsApp message from n8n
  async handleWhatsappMessage(data: any) {
    const { numero, texto, externalMessageId, rawPayload, intentClassification } = data;

    // Find or create cliente by WhatsApp number
    let cliente;
    try {
      cliente = await this.clientesService.findByWhatsapp(numero);
    } catch (error) {
      // Cliente not found - could create new or return error
      console.warn(`Cliente not found for WhatsApp ${numero}`);
      return { success: false, error: 'Cliente not found' };
    }

    // Find or create conversation
    const conversa = await this.whatsappService.findOrCreateConversa(
      cliente.id,
      'WHATSAPP_IZARSEG_OFICIAL',
    );

    // Create message record
    const mensagem = await this.whatsappService.createMensagem({
      conversaId: conversa.id,
      direction: 'IN',
      texto,
      externalMessageId,
      rawPayload,
      processado: false,
    });

    // Create interaction record
    await this.prisma.interacao.create({
      data: {
        clienteId: cliente.id,
        tipo: 'WHATSAPP',
        origem: 'CLIENTE',
        titulo: 'Mensagem WhatsApp recebida',
        descricao: texto,
      },
    });

    // Emit real-time notification to operators
    this.notificationsGateway.emitToAll('mensagemWhatsappRecebida', {
      clienteId: cliente.id,
      clienteNome: cliente.nomeCompleto || cliente.razaoSocial,
      mensagemId: mensagem.id,
      texto,
      conversaId: conversa.id,
    });

    return {
      success: true,
      clienteId: cliente.id,
      conversaId: conversa.id,
      mensagemId: mensagem.id,
    };
  }
}
