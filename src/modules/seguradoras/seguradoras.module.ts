import { Module } from '@nestjs/common';
import { SeguradorasService } from './seguradoras.service';
import { SeguradorasController } from './seguradoras.controller';

@Module({
  controllers: [SeguradorasController],
  providers: [SeguradorasService],
  exports: [SeguradorasService],
})
export class SeguradorasModule {}
