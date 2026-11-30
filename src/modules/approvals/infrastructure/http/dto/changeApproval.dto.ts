import { IsEnum } from 'class-validator';
import { ChangeApprovalStatusEnum } from '../../../../../enums/approvals';

export class ChangeApprovalDto {
  @IsEnum(ChangeApprovalStatusEnum, {
    message: `Status must be a valid enum value (${Object.values(ChangeApprovalStatusEnum).join(', ')})`,
  })
  status: ChangeApprovalStatusEnum;
}
