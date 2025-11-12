import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClienteDto, UpdateClienteDto } from './dto';

@Injectable()
export class ClientesService {
  constructor(private prisma: PrismaService) {}

  async create(createClienteDto: CreateClienteDto) {
    // Check if documento already exists
    const existing = await this.prisma.cliente.findUnique({
      where: { documento: createClienteDto.documento },
    });

    if (existing) {
      throw new BadRequestException('Cliente with this document already exists');
    }

    const { contatos, enderecos, ...clienteData } = createClienteDto;

    return this.prisma.cliente.create({
      data: {
        ...clienteData,
        contatos: contatos
          ? {
              create: contatos as any,
            }
          : undefined,
        enderecos: enderecos
          ? {
              create: enderecos as any,
            }
          : undefined,
      },
      include: {
        contatos: true,
        enderecos: true,
      },
    });
  }

  async findAll(filters?: {
    tipo?: string;
    documento?: string;
    search?: string;
  }) {
    const where: any = {};

    if (filters?.tipo) {
      where.tipo = filters.tipo;
    }

    if (filters?.documento) {
      where.documento = { contains: filters.documento };
    }

    if (filters?.search) {
      where.OR = [
        { nomeCompleto: { contains: filters.search, mode: 'insensitive' } },
        { razaoSocial: { contains: filters.search, mode: 'insensitive' } },
        { documento: { contains: filters.search } },
      ];
    }

    return this.prisma.cliente.findMany({
      where,
      include: {
        contatos: true,
        enderecos: true,
        _count: {
          select: {
            contratos: true,
          },
        },
      },
      orderBy: [{ nomeCompleto: 'asc' }, { razaoSocial: 'asc' }],
    });
  }

  async findOne(id: string) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id },
      include: {
        contatos: true,
        enderecos: true,
        contratos: {
          include: {
            produto: {
              include: {
                seguradora: true,
              },
            },
          },
        },
        documentos: true,
        interacoes: {
          orderBy: { criadoEm: 'desc' },
          take: 20,
        },
      },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente with ID ${id} not found`);
    }

    return cliente;
  }

  async findByWhatsapp(numero: string) {
    const cliente = await this.prisma.cliente.findFirst({
      where: {
        contatos: {
          some: {
            tipo: 'WHATSAPP',
            valor: numero,
          },
        },
      },
      include: {
        contatos: true,
      },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente with WhatsApp ${numero} not found`);
    }

    return cliente;
  }

  async update(id: string, updateClienteDto: UpdateClienteDto) {
    await this.findOne(id); // Check if exists

    return this.prisma.cliente.update({
      where: { id },
      data: updateClienteDto,
      include: {
        contatos: true,
        enderecos: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Check if exists
    return this.prisma.cliente.delete({ where: { id } });
  }

  // Contact management
  async addContato(clienteId: string, contatoData: any) {
    await this.findOne(clienteId); // Check if client exists

    return this.prisma.clienteContato.create({
      data: {
        ...contatoData,
        clienteId,
      },
    });
  }

  async removeContato(contatoId: string) {
    return this.prisma.clienteContato.delete({
      where: { id: contatoId },
    });
  }

  // Address management
  async addEndereco(clienteId: string, enderecoData: any) {
    await this.findOne(clienteId); // Check if client exists

    return this.prisma.clienteEndereco.create({
      data: {
        ...enderecoData,
        clienteId,
      },
    });
  }

  async removeEndereco(enderecoId: string) {
    return this.prisma.clienteEndereco.delete({
      where: { id: enderecoId },
    });
  }
}
