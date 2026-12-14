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

@Controller()
export class ApiRootController {
  @Get()
  getRoot() {
    return {
      status: "ok" as const,
      service: "goshop-api" as const,
      health: "/api/health",
      documentation: "/docs",
    };
  }
}

@Module({
  controllers: [HealthController, ApiRootController],
  providers: [HealthService],
})
export class HealthModule {}
