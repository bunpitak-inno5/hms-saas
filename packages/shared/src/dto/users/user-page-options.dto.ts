import { PageOptionsDto } from '../common/page-options.dto';

export class UserPageOptionsDto extends PageOptionsDto {
    name?: string;
    email?: string;
    roleId?: string;
}
