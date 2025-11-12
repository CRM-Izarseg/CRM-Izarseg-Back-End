import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientesService } from './clientes.service';
import { CreateClienteDto, UpdateClienteDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('clientes')
@UseGuards(JwtAuthGuard)
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
  create(@Body() createClienteDto: CreateClienteDto) {
    return this.clientesService.create(createClienteDto);
  }

  @Get()
  findAll(
    @Query('tipo') tipo?: string,
    @Query('documento') documento?: string,
    @Query('search') search?: string,
  ) {
    return this.clientesService.findAll({ tipo, documento, search });
  }

  @Get('by-whatsapp')
  findByWhatsapp(@Query('numero') numero: string) {
    return this.clientesService.findByWhatsapp(numero);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clientesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateClienteDto: UpdateClienteDto) {
    return this.clientesService.update(id, updateClienteDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.clientesService.remove(id);
  }

  // Contact management
  @Post(':id/contatos')
  addContato(@Param('id') id: string, @Body() contatoData: any) {
    return this.clientesService.addContato(id, contatoData);
  }

  @Delete('contatos/:contatoId')
  removeContato(@Param('contatoId') contatoId: string) {
    return this.clientesService.removeContato(contatoId);
  }

  // Address management
  @Post(':id/enderecos')
  addEndereco(@Param('id') id: string, @Body() enderecoData: any) {
    return this.clientesService.addEndereco(id, enderecoData);
  }

  @Delete('enderecos/:enderecoId')
  removeEndereco(@Param('enderecoId') enderecoId: string) {
    return this.clientesService.removeEndereco(enderecoId);
  }
}
