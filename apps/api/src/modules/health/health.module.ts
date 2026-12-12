import { Controller, Get, Inject, Injectable, Module } from "@nestjs/common";

@Injectable()
export class HealthService {
  getHealth() {
    return {
      status: "ok" as const,
      service: "goshop-api" as const,
      timestamp: new Date().toISOString(),
    };
  }
}

@Controller("health")
export class HealthController {
  constructor(
    @Inject(HealthService)
    private readonly healthService: HealthService,
  ) {}

  @Get()
  getHealth() {
    return this.healthService.getHealth();
  }

  @Get("ready")
  getReady() {
    return this.healthService.getHealth();
  }
}

@Module({
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
