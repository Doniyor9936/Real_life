import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/index.js';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
/** Administrator va o'qituvchi */
export const Staff = () => Roles(Role.ADMIN, Role.TEACHER);
