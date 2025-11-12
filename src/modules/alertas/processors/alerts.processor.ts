import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlertasService } from '../alertas.service';
import axios from 'axios';

@Processor('alerts')
@Injectable()
export class AlertsProcessor extends WorkerHost {
  constructor(
    private alertasService: AlertasService,
    private configService: ConfigService,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    const { alertaId } = job.data;

    console.log(`Processing alert ${alertaId}...`);

    try {
      const alerta = await this.alertasService.findOne(alertaId);

      // Update status to DISPARANDO
      await this.alertasService.updateStatus(alertaId, 'DISPARANDO', true);

      // Prepare payload for n8n
      const payload = {
        alertaId: alerta.id,
        tipo: alerta.tipo,
        canal: alerta.canal,
        cliente: {
          id: alerta.cliente.id,
          nome: alerta.cliente.nomeCompleto || alerta.cliente.razaoSocial,
          whatsapp:
            alerta.cliente.contatos.find((c) => c.tipo === 'WHATSAPP' && c.receberNotificacoes)
              ?.valor || null,
          email:
            alerta.cliente.contatos.find((c) => c.tipo === 'EMAIL' && c.receberNotificacoes)
              ?.valor || null,
        },
        contexto: alerta.payloadContexto,
      };

      // Call n8n webhook
      const n8nUrl = this.configService.get('N8N_WEBHOOK_URL');

      if (n8nUrl) {
        const response = await axios.post(`${n8nUrl}/alert-expiration`, payload, {
          timeout: 30000,
        });

        console.log(`n8n response:`, response.data);

        // Update status to DISPARADO
        await this.alertasService.updateStatus(alertaId, 'DISPARADO');

        return { success: true, alertaId };
      } else {
        console.warn('N8N_WEBHOOK_URL not configured, skipping external dispatch');
        await this.alertasService.updateStatus(alertaId, 'DISPARADO');
        return { success: true, alertaId, warning: 'n8n not configured' };
      }
    } catch (error) {
      console.error(`Error dispatching alert ${alertaId}:`, error.message);

      // Update status to ERRO
      await this.alertasService.updateStatus(alertaId, 'ERRO');

      throw error;
    }
  }
}
