import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  QuestReroll,
  QuestSettings,
  QuestSettingsInput,
  questSettingsInputSchema,
  QuestsOverview,
} from '@pd/contracts';
import {AuthUser, CurrentUser} from '../auth/current-user.decorator';
import {ServerActions} from '../sync/server-actions';
import {ZodValidationPipe} from '../validation/zod-validation.pipe';
import {
  QUEST_REROLL_ACTION,
  QUEST_SKIP_ACTION,
  QuestsService,
} from './quests.service';

@Controller('quests')
export class QuestsController {
  constructor(
    private readonly quests: QuestsService,
    private readonly actions: ServerActions,
  ) {}

  /** Today's and this week's quests; also checks their progress. */
  @Get()
  overview(@CurrentUser() user: AuthUser): Promise<QuestsOverview> {
    return this.quests.overview(user.id);
  }

  @Get('settings')
  settings(@CurrentUser() user: AuthUser): Promise<QuestSettings> {
    return this.quests.settings(user.id);
  }

  @Put('settings')
  updateSettings(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(questSettingsInputSchema))
    input: QuestSettingsInput,
  ): Promise<QuestSettings> {
    return this.quests.updateSettings(user.id, input);
  }

  /** Swaps today's unfinished quests, once a day (on the server: it gives quests). */
  @Post('reroll')
  @HttpCode(200)
  reroll(@CurrentUser() user: AuthUser): Promise<QuestReroll> {
    return this.actions.run<QuestReroll>(user.id, QUEST_REROLL_ACTION);
  }

  @Post(':id/skip')
  @HttpCode(204)
  async skip(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.actions.run(user.id, QUEST_SKIP_ACTION, {id});
  }
}
