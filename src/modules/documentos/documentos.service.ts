import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DocumentosService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.documento.create({
      data,
      include: {
        cliente: {
          select: {
            id: true,
            nomeCompleto: true,
            razaoSocial: true,
          },
        },
        contrato: {
          select: {
            id: true,
            numeroApolice: true,
          },
        },
      },
    });
  }

  async findAll(filters?: {
    clienteId?: string;
    contratoId?: string;
    tipo?: string;
  }) {
    const where: any = {};
    if (filters?.clienteId) where.clienteId = filters.clienteId;
    if (filters?.contratoId) where.contratoId = filters.contratoId;
    if (filters?.tipo) where.tipo = filters.tipo;

    return this.prisma.documento.findMany({
      where,
      include: {
        cliente: {
          select: {
            id: true,
            nomeCompleto: true,
            razaoSocial: true,
          },
        },
        contrato: {
          select: {
            id: true,
            numeroApolice: true,
          },
        },
        uploadPorUsuario: {
          select: {
            id: true,
            nome: true,
          },
        },
      },
      orderBy: { uploadEm: 'desc' },
    });
  }

  async findOne(id: string) {
    const documento = await this.prisma.documento.findUnique({
      where: { id },
      include: {
        cliente: true,
        contrato: true,
        uploadPorUsuario: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
      },
    });

    if (!documento) {
      throw new NotFoundException(`Documento with ID ${id} not found`);
    }

    return documento;
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.documento.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.documento.delete({ where: { id } });
  }
}
