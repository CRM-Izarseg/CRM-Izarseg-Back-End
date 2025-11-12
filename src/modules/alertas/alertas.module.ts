import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AlertasService } from './alertas.service';
import { AlertasController } from './alertas.controller';
import { GenerateExpirationAlertsService } from './services/generate-expiration-alerts.service';
import { DispatchAlertsService } from './services/dispatch-alerts.service';
import { AlertsProcessor } from './processors/alerts.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'alerts',
    }),
  ],
  controllers: [AlertasController],
  providers: [
    AlertasService,
    GenerateExpirationAlertsService,
    DispatchAlertsService,
    AlertsProcessor,
  ],
  exports: [AlertasService, GenerateExpirationAlertsService, DispatchAlertsService],
})
export class AlertasModule {}
