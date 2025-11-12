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
import { ContratosService } from './contratos.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('contratos')
@UseGuards(JwtAuthGuard)
export class ContratosController {
  constructor(private readonly contratosService: ContratosService) {}

  @Post()
  create(@Body() data: any) {
    return this.contratosService.create(data);
  }

  @Get()
  findAll(
    @Query('clienteId') clienteId?: string,
    @Query('produtoId') produtoId?: string,
    @Query('status') status?: string,
    @Query('responsavelId') responsavelId?: string,
  ) {
    return this.contratosService.findAll({ clienteId, produtoId, status, responsavelId });
  }

  @Get('parcelas-vencendo')
  findParcelasVencendo(@Query('days') days?: string) {
    return this.contratosService.findParcelasVencendo(days ? parseInt(days) : 7);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contratosService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.contratosService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contratosService.remove(id);
  }

  // Installments (Parcelas)
  @Post(':id/parcelas')
  createParcela(@Param('id') id: string, @Body() data: any) {
    return this.contratosService.createParcela(id, data);
  }

  @Get(':id/parcelas')
  findParcelas(@Param('id') id: string, @Query('situacao') situacao?: string) {
    return this.contratosService.findParcelas(id, { situacao });
  }

  @Patch('parcelas/:parcelaId')
  updateParcela(@Param('parcelaId') parcelaId: string, @Body() data: any) {
    return this.contratosService.updateParcela(parcelaId, data);
  }

  @Delete('parcelas/:parcelaId')
  deleteParcela(@Param('parcelaId') parcelaId: string) {
    return this.contratosService.deleteParcela(parcelaId);
  }
}
