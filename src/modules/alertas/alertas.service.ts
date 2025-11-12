import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AlertasService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.alerta.create({
      data,
      include: {
        cliente: true,
        contrato: true,
        parcela: true,
      },
    });
  }

  async findAll(filters?: {
    clienteId?: string;
    contratoId?: string;
    tipo?: string;
    canal?: string;
    status?: string;
  }) {
    const where: any = {};
    if (filters?.clienteId) where.clienteId = filters.clienteId;
    if (filters?.contratoId) where.contratoId = filters.contratoId;
    if (filters?.tipo) where.tipo = filters.tipo;
    if (filters?.canal) where.canal = filters.canal;
    if (filters?.status) where.status = filters.status;

    return this.prisma.alerta.findMany({
      where,
      include: {
        cliente: {
          select: {
            id: true,
            tipo: true,
            nomeCompleto: true,
            razaoSocial: true,
          },
        },
        contrato: {
          select: {
            id: true,
            numeroApolice: true,
            produto: true,
          },
        },
        parcela: {
          select: {
            id: true,
            numeroParcela: true,
            dataVencimento: true,
            valor: true,
          },
        },
      },
      orderBy: { criadoEm: 'desc' },
    });
  }

  async findOne(id: string) {
    const alerta = await this.prisma.alerta.findUnique({
      where: { id },
      include: {
        cliente: {
          include: {
            contatos: true,
          },
        },
        contrato: {
          include: {
            produto: {
              include: {
                seguradora: true,
              },
            },
          },
        },
        parcela: true,
        mensagensWhatsapp: true,
      },
    });

    if (!alerta) {
      throw new NotFoundException(`Alerta with ID ${id} not found`);
    }

    return alerta;
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.alerta.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.alerta.delete({ where: { id } });
  }

  // Find alerts scheduled for dispatch
  async findScheduledAlerts() {
    const now = new Date();

    return this.prisma.alerta.findMany({
      where: {
        status: 'AGENDADO',
        dataDisparoPrevista: {
          lte: now,
        },
      },
      include: {
        cliente: {
          include: {
            contatos: true,
          },
        },
        contrato: {
          include: {
            produto: {
              include: {
                seguradora: true,
              },
            },
          },
        },
        parcela: true,
      },
    });
  }

  // Update alert status
  async updateStatus(id: string, status: string, incrementTentativas = false) {
    const data: any = {
      status,
      ultimaTentativaEm: new Date(),
    };

    if (incrementTentativas) {
      data.tentativas = {
        increment: 1,
      };
    }

    return this.prisma.alerta.update({
      where: { id },
      data,
    });
  }
}
