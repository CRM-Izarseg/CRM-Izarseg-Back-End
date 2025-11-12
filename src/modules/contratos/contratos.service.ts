import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ContratosService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.contrato.create({
      data,
      include: {
        cliente: true,
        produto: {
          include: {
            seguradora: true,
          },
        },
        responsavel: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
      },
    });
  }

  async findAll(filters?: {
    clienteId?: string;
    produtoId?: string;
    status?: string;
    responsavelId?: string;
  }) {
    const where: any = {};
    if (filters?.clienteId) where.clienteId = filters.clienteId;
    if (filters?.produtoId) where.produtoId = filters.produtoId;
    if (filters?.status) where.status = filters.status;
    if (filters?.responsavelId) where.responsavelId = filters.responsavelId;

    return this.prisma.contrato.findMany({
      where,
      include: {
        cliente: {
          select: {
            id: true,
            tipo: true,
            nomeCompleto: true,
            razaoSocial: true,
            documento: true,
          },
        },
        produto: {
          include: {
            seguradora: true,
          },
        },
        responsavel: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
        _count: {
          select: {
            parcelas: true,
          },
        },
      },
      orderBy: { criadoEm: 'desc' },
    });
  }

  async findOne(id: string) {
    const contrato = await this.prisma.contrato.findUnique({
      where: { id },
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
        responsavel: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
        parcelas: {
          orderBy: { numeroParcela: 'asc' },
        },
        documentos: true,
        alertas: {
          orderBy: { criadoEm: 'desc' },
        },
      },
    });

    if (!contrato) {
      throw new NotFoundException(`Contrato with ID ${id} not found`);
    }

    return contrato;
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.contrato.update({
      where: { id },
      data,
      include: {
        cliente: true,
        produto: {
          include: {
            seguradora: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.contrato.delete({ where: { id } });
  }

  // Installments (Parcelas) management
  async createParcela(contratoId: string, parcelaData: any) {
    await this.findOne(contratoId);

    return this.prisma.contratoParcela.create({
      data: {
        ...parcelaData,
        contratoId,
      },
    });
  }

  async findParcelas(contratoId: string, filters?: { situacao?: string }) {
    const where: any = { contratoId };
    if (filters?.situacao) {
      where.situacao = filters.situacao;
    }

    return this.prisma.contratoParcela.findMany({
      where,
      include: {
        contrato: {
          include: {
            cliente: {
              select: {
                id: true,
                nomeCompleto: true,
                razaoSocial: true,
              },
            },
            produto: true,
          },
        },
      },
      orderBy: { numeroParcela: 'asc' },
    });
  }

  async updateParcela(parcelaId: string, data: any) {
    return this.prisma.contratoParcela.update({
      where: { id: parcelaId },
      data,
    });
  }

  async deleteParcela(parcelaId: string) {
    return this.prisma.contratoParcela.delete({
      where: { id: parcelaId },
    });
  }

  // Find parcelas vencendo (expiring soon)
  async findParcelasVencendo(days: number = 7) {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + days);

    return this.prisma.contratoParcela.findMany({
      where: {
        dataVencimento: {
          gte: today,
          lte: futureDate,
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
      orderBy: { dataVencimento: 'asc' },
    });
  }
}
