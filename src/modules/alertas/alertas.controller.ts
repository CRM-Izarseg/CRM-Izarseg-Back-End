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
import { AlertasService } from './alertas.service';
import { GenerateExpirationAlertsService } from './services/generate-expiration-alerts.service';
import { DispatchAlertsService } from './services/dispatch-alerts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('alertas')
@UseGuards(JwtAuthGuard)
export class AlertasController {
  constructor(
    private readonly alertasService: AlertasService,
    private readonly generateService: GenerateExpirationAlertsService,
    private readonly dispatchService: DispatchAlertsService,
  ) {}

  @Post()
  create(@Body() data: any) {
    return this.alertasService.create(data);
  }

  @Get()
  findAll(
    @Query('clienteId') clienteId?: string,
    @Query('contratoId') contratoId?: string,
    @Query('tipo') tipo?: string,
    @Query('canal') canal?: string,
    @Query('status') status?: string,
  ) {
    return this.alertasService.findAll({ clienteId, contratoId, tipo, canal, status });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.alertasService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.alertasService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.alertasService.remove(id);
  }

  // Manual triggers for jobs
  @Post('generate')
  async generateAlerts() {
    await this.generateService.generateExpirationAlerts();
    return { message: 'Alerts generation triggered' };
  }

  @Post('dispatch')
  async dispatchAlerts() {
    await this.dispatchService.dispatchScheduledAlerts();
    return { message: 'Alerts dispatch triggered' };
  }
}
