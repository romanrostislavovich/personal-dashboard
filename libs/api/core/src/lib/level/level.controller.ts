import {Controller, Get} from '@nestjs/common';
import {PlayerLevel} from '@pd/contracts';
import {AuthUser, CurrentUser} from '../auth/current-user.decorator';
import {LevelService} from './level.service';

@Controller('level')
export class LevelController {
  constructor(private readonly levels: LevelService) {}

  /** The player level: XP of achievements and quests, the title. */
  @Get()
  level(@CurrentUser() user: AuthUser): Promise<PlayerLevel> {
    return this.levels.level(user.id);
  }
}
