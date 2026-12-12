import {
  Controller,
  Module,
  Post,
  NotImplementedException,
} from "@nestjs/common";

@Controller("v1/intelligence")
export class IntelligenceController {
  @Post("interpret-list")
  interpretList() {
    throw new NotImplementedException(
      "AI interpretation workflow is pending migration",
    );
  }
}

@Module({ controllers: [IntelligenceController] })
export class IntelligenceModule {}
