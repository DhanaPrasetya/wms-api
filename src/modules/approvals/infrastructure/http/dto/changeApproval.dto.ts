import { IsEnum, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApprovalStatusEnum } from '../../../../../enums/approvals';

export class ChangeApprovalDto {
  @Type(() => Number)
  @IsString({
    message: 'ID must be a valid UUID',
  })
  id: string;

  @IsEnum(ApprovalStatusEnum, {
    message: `Status must be a valid ApprovalStatusEnum value (${Object.values(ApprovalStatusEnum).join(', ')})`,
  })
  status: ApprovalStatusEnum;
}
