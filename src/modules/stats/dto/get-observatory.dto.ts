import { createZodDto } from 'nestjs-zod';

import { GetObservatoryCommand } from '@libs/contracts/commands';

export class GetObservatoryResponseDto extends createZodDto(GetObservatoryCommand.ResponseSchema) {}
