import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SeguradorasService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.seguradora.create({ data });
  }

  async findAll() {
    return this.prisma.seguradora.findMany({
      include: {
        _count: {
          select: { produtos: true },
        },
      },
      orderBy: { nome: 'asc' },
    });
  }

  async findOne(id: string) {
    const seguradora = await this.prisma.seguradora.findUnique({
      where: { id },
      include: {
        produtos: true,
      },
    });

    if (!seguradora) {
      throw new NotFoundException(`Seguradora with ID ${id} not found`);
    }

    return seguradora;
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.seguradora.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.seguradora.delete({ where: { id } });
  }
}
