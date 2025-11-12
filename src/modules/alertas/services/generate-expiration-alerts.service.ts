import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class GenerateExpirationAlertsService {
  constructor(private prisma: PrismaService) {}

  // Run daily at 6 AM
  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  async handleCron() {
    console.log('🔔 Running daily alert generation job...');
    await this.generateExpirationAlerts();
  }

  async generateExpirationAlerts() {
    console.log('Generating expiration alerts...');

    // Rules: 7 days, 3 days, and same day before due date
    const rules = [
      { days: 7, label: '7 days before' },
      { days: 3, label: '3 days before' },
      { days: 0, label: 'same day' },
    ];

    for (const rule of rules) {
      await this.generateParcelaAlerts(rule.days, rule.label);
      await this.generateContratoAlerts(rule.days, rule.label);
    }

    console.log('✅ Alert generation completed');
  }

  private async generateParcelaAlerts(daysOffset: number, label: string) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysOffset);
    targetDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // Find parcelas expiring at target date
    const parcelas = await this.prisma.contratoParcela.findMany({
      where: {
        dataVencimento: {
          gte: targetDate,
          lt: nextDay,
        },
        situacao: 'ABERTA',
      },
      include: {
        contrato: {
          include: {
            cliente: {
              include: {
                contatos: true,
              },
            },
            produto: {
              include: {
                seguradora: true,
              },
            },
          },
        },
      },
    });

    for (const parcela of parcelas) {
      // Check if alert already exists for this parcela and offset
      const existing = await this.prisma.alerta.findFirst({
        where: {
          parcelaId: parcela.id,
          tipo: 'VENCIMENTO_PARCELA',
          dataReferencia: parcela.dataVencimento,
          dataDisparoPrevista: targetDate,
        },
      });

      if (existing) {
        continue; // Skip if already created
      }

      // Get WhatsApp contact
      const whatsappContact = parcela.contrato.cliente.contatos.find(
        (c) => c.tipo === 'WHATSAPP' && c.receberNotificacoes,
      );

      const canal = whatsappContact ? 'WHATSAPP' : 'EMAIL';

      // Create alert
      await this.prisma.alerta.create({
        data: {
          clienteId: parcela.contrato.clienteId,
          contratoId: parcela.contratoId,
          parcelaId: parcela.id,
          tipo: 'VENCIMENTO_PARCELA',
          canal,
          dataReferencia: parcela.dataVencimento,
          dataDisparoPrevista: targetDate,
          status: 'AGENDADO',
          payloadContexto: {
            nomeCliente: parcela.contrato.cliente.nomeCompleto || parcela.contrato.cliente.razaoSocial,
            numeroParcela: parcela.numeroParcela,
            valor: parcela.valor.toString(),
            dataVencimento: parcela.dataVencimento.toISOString(),
            nomeProduto: parcela.contrato.produto.nome,
            seguradora: parcela.contrato.produto.seguradora.nome,
            numeroApolice: parcela.contrato.numeroApolice,
            diasAntecedencia: daysOffset,
            label,
          },
        },
      });

      console.log(
        `Created VENCIMENTO_PARCELA alert for parcela ${parcela.numeroParcela} - ${label}`,
      );
    }
  }

  private async generateContratoAlerts(daysOffset: number, label: string) {
    // Generate contract renewal alerts (30 days and 7 days before end date)
    if (daysOffset !== 30 && daysOffset !== 7) {
      return; // Only 30 and 7 days for contract renewals
    }

    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysOffset);
    targetDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const contratos = await this.prisma.contrato.findMany({
      where: {
        dataFimVigencia: {
          gte: targetDate,
          lt: nextDay,
        },
        status: 'ATIVO',
      },
      include: {
        cliente: {
          include: {
            contatos: true,
          },
        },
        produto: {
          include: {
            seguradora: true,
          },
        },
      },
    });

    for (const contrato of contratos) {
      const existing = await this.prisma.alerta.findFirst({
        where: {
          contratoId: contrato.id,
          tipo: 'RENOVACAO',
          dataReferencia: contrato.dataFimVigencia,
          dataDisparoPrevista: targetDate,
        },
      });

      if (existing) {
        continue;
      }

      const whatsappContact = contrato.cliente.contatos.find(
        (c) => c.tipo === 'WHATSAPP' && c.receberNotificacoes,
      );

      const canal = whatsappContact ? 'WHATSAPP' : 'EMAIL';

      await this.prisma.alerta.create({
        data: {
          clienteId: contrato.clienteId,
          contratoId: contrato.id,
          tipo: 'RENOVACAO',
          canal,
          dataReferencia: contrato.dataFimVigencia,
          dataDisparoPrevista: targetDate,
          status: 'AGENDADO',
          payloadContexto: {
            nomeCliente: contrato.cliente.nomeCompleto || contrato.cliente.razaoSocial,
            dataFimVigencia: contrato.dataFimVigencia.toISOString(),
            nomeProduto: contrato.produto.nome,
            seguradora: contrato.produto.seguradora.nome,
            numeroApolice: contrato.numeroApolice,
            diasAntecedencia: daysOffset,
            label,
          },
        },
      });

      console.log(`Created RENOVACAO alert for contrato ${contrato.numeroApolice} - ${label}`);
    }
  }
}
