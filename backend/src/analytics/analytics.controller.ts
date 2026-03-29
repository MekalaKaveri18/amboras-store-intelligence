import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

const VALID_EVENT_TYPES = [
  'page_view',
  'add_to_cart',
  'remove_from_cart',
  'checkout_started',
  'purchase',
] as const;

type AuthenticatedRequest = {
  user: {
    userId: string;
    email: string;
    storeId: string;
  };
};

class EventDataDto {
  @IsOptional()
  @IsString()
  product_id?: string;

  @IsOptional()
  @IsNumber()
  amount?: number;

  @IsOptional()
  @IsString()
  currency?: string;
}

class IngestEventDto {
  @IsNotEmpty()
  @IsString()
  event_id: string;

  @IsIn(VALID_EVENT_TYPES)
  event_type: string;

  @IsISO8601()
  timestamp: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => EventDataDto)
  data?: EventDataDto;
}

// ─── Controller ───────────────────────────────────────────────────────────────

@Controller('api/v1/analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * GET /api/v1/analytics/overview
   *
   * Returns revenue totals (today/week/month), event breakdowns, and
   * conversion rate. Multi-tenant: storeId comes from the JWT, not the URL,
   * so users can never query another store's data.
   */
  @Get('overview')
  getOverview(@Request() req: AuthenticatedRequest) {
    return this.analyticsService.getOverview(req.user.storeId);
  }

  /**
   * GET /api/v1/analytics/top-products
   * Returns top 10 products by revenue for the authenticated store.
   */
  @Get('top-products')
  getTopProducts(@Request() req: AuthenticatedRequest) {
    return this.analyticsService.getTopProducts(req.user.storeId);
  }

  /**
   * GET /api/v1/analytics/recent-activity
   * Returns the last 20 events for the authenticated store.
   */
  @Get('recent-activity')
  getRecentActivity(@Request() req: AuthenticatedRequest) {
    return this.analyticsService.getRecentActivity(req.user.storeId);
  }

  /**
   * GET /api/v1/analytics/revenue-chart
   * Returns daily revenue for the last 30 days (used by the line chart).
   */
  @Get('revenue-chart')
  getRevenueChart(@Request() req: AuthenticatedRequest) {
    return this.analyticsService.getRevenueChart(req.user.storeId);
  }

  /**
   * POST /api/v1/analytics/events
   * Ingest a new event. In production this would be a separate high-throughput
   * service, but for the demo it's co-located.
   */
  @Post('events')
  @HttpCode(HttpStatus.ACCEPTED)
  ingestEvent(@Body() dto: IngestEventDto, @Request() req: AuthenticatedRequest) {
    return this.analyticsService.ingestEvent({
      ...dto,
      store_id: req.user.storeId,
    });
  }
}
