import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { SeguradorasService } from './seguradoras.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('seguradoras')
@UseGuards(JwtAuthGuard)
export class SeguradorasController {
  constructor(private readonly seguradorasService: SeguradorasService) {}

  @Post()
  create(@Body() data: any) {
    return this.seguradorasService.create(data);
  }

  @Get()
  findAll() {
    return this.seguradorasService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.seguradorasService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.seguradorasService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.seguradorasService.remove(id);
  }
}
