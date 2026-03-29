import { Module } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { CacheService } from './cache.service';

@Module({
  controllers: [AnalyticsController],
  providers: [AnalyticsService, CacheService],
})
export class AnalyticsModule {}
