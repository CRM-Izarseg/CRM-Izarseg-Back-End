import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ProdutosService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.produto.create({
      data,
      include: {
        seguradora: true,
      },
    });
  }

  async findAll(filters?: { tipo?: string; seguradoraId?: string }) {
    const where: any = {};
    if (filters?.tipo) where.tipo = filters.tipo;
    if (filters?.seguradoraId) where.seguradoraId = filters.seguradoraId;

    return this.prisma.produto.findMany({
      where,
      include: {
        seguradora: true,
        _count: {
          select: { contratos: true },
        },
      },
      orderBy: { nome: 'asc' },
    });
  }

  async findOne(id: string) {
    const produto = await this.prisma.produto.findUnique({
      where: { id },
      include: {
        seguradora: true,
        contratos: {
          include: {
            cliente: true,
          },
        },
      },
    });

    if (!produto) {
      throw new NotFoundException(`Produto with ID ${id} not found`);
    }

    return produto;
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.produto.update({
      where: { id },
      data,
      include: {
        seguradora: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.produto.delete({ where: { id } });
  }
}
