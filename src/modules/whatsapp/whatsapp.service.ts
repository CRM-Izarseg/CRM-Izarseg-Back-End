import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WhatsappService {
  constructor(private prisma: PrismaService) {}

  async createConversa(data: any) {
    return this.prisma.whatsappConversa.create({
      data,
      include: {
        cliente: true,
      },
    });
  }

  async findConversas(filters?: { clienteId?: string; status?: string }) {
    const where: any = {};
    if (filters?.clienteId) where.clienteId = filters.clienteId;
    if (filters?.status) where.status = filters.status;

    return this.prisma.whatsappConversa.findMany({
      where,
      include: {
        cliente: {
          select: {
            id: true,
            nomeCompleto: true,
            razaoSocial: true,
          },
        },
        _count: {
          select: {
            mensagens: true,
          },
        },
      },
      orderBy: { atualizadoEm: 'desc' },
    });
  }

  async findOneConversa(id: string) {
    const conversa = await this.prisma.whatsappConversa.findUnique({
      where: { id },
      include: {
        cliente: true,
        mensagens: {
          orderBy: { dataHora: 'asc' },
        },
      },
    });

    if (!conversa) {
      throw new NotFoundException(`Conversa with ID ${id} not found`);
    }

    return conversa;
  }

  async createMensagem(data: any) {
    return this.prisma.whatsappMensagem.create({
      data,
      include: {
        conversa: {
          include: {
            cliente: true,
          },
        },
        alerta: true,
      },
    });
  }

  async findMensagens(conversaId: string) {
    return this.prisma.whatsappMensagem.findMany({
      where: { conversaId },
      orderBy: { dataHora: 'asc' },
    });
  }

  async markMensagemAsProcessed(id: string) {
    return this.prisma.whatsappMensagem.update({
      where: { id },
      data: { processado: true },
    });
  }

  // Find or create conversation for a client
  async findOrCreateConversa(clienteId: string, canal: string) {
    let conversa = await this.prisma.whatsappConversa.findFirst({
      where: {
        clienteId,
        canal,
        status: 'ATIVA',
      },
    });

    if (!conversa) {
      conversa = await this.prisma.whatsappConversa.create({
        data: {
          clienteId,
          canal,
          status: 'ATIVA',
        },
      });
    }

    return conversa;
  }
}
