import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import compression from "compression";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.setGlobalPrefix("api");
  const config = app.get(ConfigService);
  const origins = config
    .getOrThrow<string>("CORS_ORIGINS")
    .split(",")
    .map((origin) => origin.trim());

  app.enableCors({ origin: origins });
  app.use(helmet());
  app.use(compression());
  app.enableShutdownHooks();

  const swagger = new DocumentBuilder()
    .setTitle("GoShop API")
    .setDescription("GoShop modular-monolith platform API")
    .setVersion("1.0.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup("docs", app, document);

  const port = config.getOrThrow<number>("API_PORT");
  await app.listen(port, "0.0.0.0");
  Logger.log(`GoShop API listening on http://localhost:${port}`, "Bootstrap");
}

void bootstrap();
