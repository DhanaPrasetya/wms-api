import { Body, Controller, Post } from '@nestjs/common';
import { UserService } from '../../application/user.service';
import { RegisteringDto } from './dto/registering.dto';
import { Auth } from '../../../../common/decorators/auth.decorators';
import { UserRolesEnum } from '../../../../enums/userRoles';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Auth({ allowedRoles: [UserRolesEnum.ROOT_ADMIN] }) // jwt verif, role whitelist verif, and user throttling
  @Post()
  async registeringUser(@Body() registeringDto: RegisteringDto) {
    await this.userService.registeringUser(registeringDto);

    return { message: 'User registered successfully!' };
  }
}
