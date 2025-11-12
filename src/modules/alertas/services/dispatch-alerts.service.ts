import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AlertasService } from '../alertas.service';

@Injectable()
export class DispatchAlertsService {
  constructor(
    private alertasService: AlertasService,
    @InjectQueue('alerts') private alertsQueue: Queue,
  ) {}

  // Run every hour
  @Cron(CronExpression.EVERY_HOUR)
  async handleCron() {
    console.log('📤 Running hourly alert dispatch job...');
    await this.dispatchScheduledAlerts();
  }

  async dispatchScheduledAlerts() {
    const scheduledAlerts = await this.alertasService.findScheduledAlerts();

    console.log(`Found ${scheduledAlerts.length} alerts to dispatch`);

    for (const alert of scheduledAlerts) {
      await this.alertsQueue.add('dispatch-alert', {
        alertaId: alert.id,
      });

      console.log(`Enqueued alert ${alert.id} for dispatch`);
    }

    return { dispatched: scheduledAlerts.length };
  }
}
