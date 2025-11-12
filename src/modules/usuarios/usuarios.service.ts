import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  async create(createUsuarioDto: CreateUsuarioDto) {
    const hashedPassword = await bcrypt.hash(createUsuarioDto.senha, 10);

    const { senha, ...data } = createUsuarioDto;

    return this.prisma.usuario.create({
      data: {
        ...data,
        senhaHash: hashedPassword,
      },
      select: {
        id: true,
        nome: true,
        email: true,
        ativo: true,
        role: true,
        criadoEm: true,
        atualizadoEm: true,
      },
    });
  }

  async findAll(filters?: { role?: string; ativo?: boolean }) {
    const where: any = {};
    if (filters?.role) where.role = filters.role;
    if (filters?.ativo !== undefined) where.ativo = filters.ativo;

    return this.prisma.usuario.findMany({
      where,
      select: {
        id: true,
        nome: true,
        email: true,
        ativo: true,
        role: true,
        criadoEm: true,
        atualizadoEm: true,
      },
      orderBy: { nome: 'asc' },
    });
  }

  async findOne(id: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        email: true,
        ativo: true,
        role: true,
        criadoEm: true,
        atualizadoEm: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario with ID ${id} not found`);
    }

    return usuario;
  }

  async update(id: string, updateUsuarioDto: UpdateUsuarioDto) {
    await this.findOne(id); // Check if exists

    const data: any = { ...updateUsuarioDto };

    if (updateUsuarioDto.senha) {
      data.senhaHash = await bcrypt.hash(updateUsuarioDto.senha, 10);
      delete data.senha;
    }

    return this.prisma.usuario.update({
      where: { id },
      data,
      select: {
        id: true,
        nome: true,
        email: true,
        ativo: true,
        role: true,
        criadoEm: true,
        atualizadoEm: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Check if exists
    return this.prisma.usuario.delete({ where: { id } });
  }
}
