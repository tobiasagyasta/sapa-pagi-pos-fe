This file is a merged representation of the entire codebase, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
src/
  auth/
    dto/
      login.dto.ts
    types/
      jwt-user.type.ts
    auth.controller.ts
    auth.module.ts
    auth.service.ts
    jwt-auth.guard.ts
    jwt.strategy.ts
  categories/
    dto/
      create-category.dto.ts
      update-category.dto.ts
    categories.controller.ts
    categories.module.ts
    categories.service.ts
    category.entity.ts
  common/
    decorators/
      current-user.decorator.ts
      roles.decorator.ts
    enums/
      order-status.enum.ts
      user-role.enum.ts
    filters/
      http-exception.filter.ts
    guards/
      roles.guard.ts
    interceptors/
      api-response.interceptor.ts
    transformers/
      string.transformers.ts
  config/
    typeorm.config.ts
  database/
    data-source.ts
  menus/
    dto/
      create-menu.dto.ts
      update-menu.dto.ts
    menu.entity.ts
    menus.controller.ts
    menus.module.ts
    menus.service.ts
  orders/
    dto/
      create-order-item.dto.ts
      create-order.dto.ts
      update-order-status.dto.ts
    order-item.entity.ts
    order.entity.ts
    orders.controller.ts
    orders.module.ts
    orders.service.ts
  settings/
    dto/
      update-settings.dto.ts
    settings.controller.ts
    settings.entity.ts
    settings.module.ts
    settings.service.ts
  users/
    dto/
      create-user.dto.ts
      update-user.dto.ts
    user.entity.ts
    users.controller.ts
    users.module.ts
    users.service.ts
  app.controller.spec.ts
  app.controller.ts
  app.module.ts
  app.service.ts
  main.ts
```

# Files

## File: src/auth/dto/login.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { trimLowercaseString } from '../../common/transformers/string.transformers';

export class LoginDto {
  @ApiProperty({ example: 'admin@adakitchen.test' })
  @Transform(trimLowercaseString)
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'password123', minLength: 8 })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password!: string;
}
```

## File: src/auth/types/jwt-user.type.ts
```typescript
import { UserRole } from '../../common/enums/user-role.enum';

export type JwtUser = {
  id: string;
  email: string;
  role: UserRole;
};
```

## File: src/auth/auth.controller.ts
```typescript
import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Login with email and password' })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }
}
```

## File: src/auth/auth.module.ts
```typescript
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'change-me',
      signOptions: { expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as never },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
```

## File: src/auth/auth.service.ts
```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(
      loginDto.email,
    );

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!validPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };

    return {
      message: 'Login successful',
      data: {
        accessToken: await this.jwtService.signAsync(payload),
        user: this.usersService.toResponse(user),
      },
    };
  }
}
```

## File: src/auth/jwt-auth.guard.ts
```typescript
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

## File: src/auth/jwt.strategy.ts
```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service';
import { JwtUser } from './types/jwt-user.type';

type JwtPayload = {
  sub: string;
  email: string;
  role: JwtUser['role'];
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'change-me',
    });
  }

  async validate(payload: JwtPayload): Promise<JwtUser> {
    const user = await this.usersService.findActiveById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Invalid token');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
```

## File: src/categories/dto/create-category.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { trimString } from '../../common/transformers/string.transformers';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Coffee' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name!: string;
}
```

## File: src/categories/dto/update-category.dto.ts
```typescript
import { PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
```

## File: src/categories/categories.controller.ts
```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.CASHIER)
  @ApiOperation({ summary: 'List categories' })
  findAll() {
    return this.categoriesService.findAll();
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create category' })
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoriesService.create(createCategoryDto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update category' })
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete category' })
  remove(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
```

## File: src/categories/categories.module.ts
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './category.entity';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

@Module({
  imports: [TypeOrmModule.forFeature([Category])],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
```

## File: src/categories/categories.service.ts
```typescript
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
  ) {}

  async create(createCategoryDto: CreateCategoryDto) {
    await this.ensureNameAvailable(createCategoryDto.name);
    const category = await this.categoriesRepository.save(
      this.categoriesRepository.create(createCategoryDto),
    );

    return { message: 'Category created', data: category };
  }

  async findAll() {
    const categories = await this.categoriesRepository.find({
      order: { name: 'ASC' },
    });

    return { message: 'Categories retrieved', data: categories };
  }

  async findOneEntity(id: string): Promise<Category> {
    const category = await this.categoriesRepository.findOneBy({ id });

    if (!category) {
      throw new NotFoundException(`Category with id "${id}" was not found`);
    }

    return category;
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    const category = await this.findOneEntity(id);

    if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
      await this.ensureNameAvailable(updateCategoryDto.name);
      category.name = updateCategoryDto.name;
    }

    const savedCategory = await this.categoriesRepository.save(category);
    return { message: 'Category updated', data: savedCategory };
  }

  async remove(id: string) {
    const category = await this.findOneEntity(id);
    await this.categoriesRepository.remove(category);

    return { message: 'Category deleted', data: { id } };
  }

  private async ensureNameAvailable(name: string): Promise<void> {
    const category = await this.categoriesRepository.findOne({
      where: { name },
    });

    if (category) {
      throw new ConflictException('Category name is already used');
    }
  }
}
```

## File: src/categories/category.entity.ts
```typescript
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Menu } from '../menus/menu.entity';

@Entity({ name: 'categories' })
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  name!: string;

  @OneToMany(() => Menu, (menu) => menu.category)
  menus!: Menu[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
```

## File: src/common/decorators/current-user.decorator.ts
```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtUser } from '../../auth/types/jwt-user.type';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser => {
    const request = ctx.switchToHttp().getRequest<{ user: JwtUser }>();
    return request.user;
  },
);
```

## File: src/common/decorators/roles.decorator.ts
```typescript
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enums/user-role.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
```

## File: src/common/enums/order-status.enum.ts
```typescript
export enum OrderStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}
```

## File: src/common/enums/user-role.enum.ts
```typescript
export enum UserRole {
  ADMIN = 'ADMIN',
  CASHIER = 'CASHIER',
}
```

## File: src/common/filters/http-exception.filter.ts
```typescript
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    const message = this.getMessage(exceptionResponse, exception);

    response.status(status).json({
      success: false,
      message,
      data: null,
    });
  }

  private getMessage(response: unknown, exception: unknown): string | string[] {
    if (typeof response === 'string') {
      return response;
    }

    if (response && typeof response === 'object' && 'message' in response) {
      const message = (response as { message: string | string[] }).message;
      return message;
    }

    if (exception instanceof Error) {
      return exception.message;
    }

    return 'Internal server error';
  }
}
```

## File: src/common/guards/roles.guard.ts
```typescript
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtUser } from '../../auth/types/jwt-user.type';
import { UserRole } from '../enums/user-role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!roles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: JwtUser }>();
    return !!request.user && roles.includes(request.user.role);
  }
}
```

## File: src/common/interceptors/api-response.interceptor.ts
```typescript
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

type ServiceResponse<T> = { message?: string; data?: T };

@Injectable()
export class ApiResponseInterceptor<T> implements NestInterceptor<
  T | ServiceResponse<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T | ServiceResponse<T>>,
  ): Observable<{ success: true; message: string; data: T | null }> {
    return next.handle().pipe(
      map((value) => {
        if (
          value &&
          typeof value === 'object' &&
          ('data' in value || 'message' in value)
        ) {
          const response = value;
          return {
            success: true as const,
            message: response.message ?? 'Success',
            data: response.data ?? null,
          };
        }

        return {
          success: true as const,
          message: 'Success',
          data: (value as T) ?? null,
        };
      }),
    );
  }
}
```

## File: src/common/transformers/string.transformers.ts
```typescript
export const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export const trimLowercaseString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
```

## File: src/config/typeorm.config.ts
```typescript
import 'dotenv/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';

const parseBoolean = (
  value: string | undefined,
  fallback: boolean,
): boolean => {
  if (value === undefined) {
    return fallback;
  }

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DATABASE_PORT ?? process.env.DB_PORT ?? 5432),
  username: process.env.DATABASE_USER ?? process.env.DB_USERNAME ?? 'postgres',
  password:
    process.env.DATABASE_PASSWORD ?? process.env.DB_PASSWORD ?? 'password',
  database: process.env.DATABASE_NAME ?? process.env.DB_DATABASE ?? 'ada-kitchen',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  synchronize: parseBoolean(process.env.DB_SYNCHRONIZE, true),
};

export const typeOrmModuleOptions: TypeOrmModuleOptions = {
  ...dataSourceOptions,
  autoLoadEntities: true,
};
```

## File: src/database/data-source.ts
```typescript
import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../config/typeorm.config';

export default new DataSource(dataSourceOptions);
```

## File: src/menus/dto/create-menu.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { trimString } from '../../common/transformers/string.transformers';

export class CreateMenuDto {
  @ApiProperty({ example: 'Iced Coffee' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @ApiProperty({ example: 'Cold coffee with milk', required: false })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({ example: 25000, description: 'Integer rupiah value' })
  @IsInt()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 'https://example.com/image.jpg', required: false })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  imageUrl?: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiProperty({ example: 'd88d55fc-0c2f-48da-9c18-6732a6378db6' })
  @IsUUID()
  categoryId!: string;
}
```

## File: src/menus/dto/update-menu.dto.ts
```typescript
import { PartialType } from '@nestjs/swagger';
import { CreateMenuDto } from './create-menu.dto';

export class UpdateMenuDto extends PartialType(CreateMenuDto) {}
```

## File: src/menus/menu.entity.ts
```typescript
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from '../categories/category.entity';

@Entity({ name: 'menus' })
export class Menu {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'integer' })
  price!: number;

  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true })
  imageUrl!: string | null;

  @Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable!: boolean;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId!: string;

  @ManyToOne(() => Category, (category) => category.menus, { eager: true })
  @JoinColumn({ name: 'category_id' })
  category!: Category;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt!: Date | null;
}
```

## File: src/menus/menus.controller.ts
```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MenusService } from './menus.service';

@ApiTags('Menus')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.CASHIER)
  @ApiOperation({ summary: 'List menus' })
  findAll() {
    return this.menusService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.CASHIER)
  @ApiOperation({ summary: 'Get menu by id' })
  findOne(@Param('id') id: string) {
    return this.menusService.findOne(id);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create menu' })
  create(@Body() createMenuDto: CreateMenuDto) {
    return this.menusService.create(createMenuDto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update menu' })
  update(@Param('id') id: string, @Body() updateMenuDto: UpdateMenuDto) {
    return this.menusService.update(id, updateMenuDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Soft delete menu' })
  remove(@Param('id') id: string) {
    return this.menusService.remove(id);
  }
}
```

## File: src/menus/menus.module.ts
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesModule } from '../categories/categories.module';
import { Menu } from './menu.entity';
import { MenusController } from './menus.controller';
import { MenusService } from './menus.service';

@Module({
  imports: [TypeOrmModule.forFeature([Menu]), CategoriesModule],
  controllers: [MenusController],
  providers: [MenusService],
  exports: [MenusService, TypeOrmModule],
})
export class MenusModule {}
```

## File: src/menus/menus.service.ts
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { Menu } from './menu.entity';

@Injectable()
export class MenusService {
  constructor(
    @InjectRepository(Menu)
    private readonly menusRepository: Repository<Menu>,
    private readonly categoriesService: CategoriesService,
  ) {}

  async create(createMenuDto: CreateMenuDto) {
    await this.categoriesService.findOneEntity(createMenuDto.categoryId);
    const menu = await this.menusRepository.save(
      this.menusRepository.create({
        ...createMenuDto,
        description: createMenuDto.description ?? null,
        imageUrl: createMenuDto.imageUrl ?? null,
        isAvailable: createMenuDto.isAvailable ?? true,
      }),
    );

    return { message: 'Menu created', data: menu };
  }

  async findAll() {
    const menus = await this.menusRepository.find({ order: { name: 'ASC' } });
    return { message: 'Menus retrieved', data: menus };
  }

  async findOne(id: string) {
    const menu = await this.findOneEntity(id);
    return { message: 'Menu retrieved', data: menu };
  }

  async findOneEntity(id: string): Promise<Menu> {
    const menu = await this.menusRepository.findOne({ where: { id } });

    if (!menu) {
      throw new NotFoundException(`Menu with id "${id}" was not found`);
    }

    return menu;
  }

  async update(id: string, updateMenuDto: UpdateMenuDto) {
    const menu = await this.findOneEntity(id);

    if (updateMenuDto.categoryId) {
      await this.categoriesService.findOneEntity(updateMenuDto.categoryId);
      menu.categoryId = updateMenuDto.categoryId;
    }

    if (updateMenuDto.name !== undefined) menu.name = updateMenuDto.name;
    if (updateMenuDto.description !== undefined) {
      menu.description = updateMenuDto.description ?? null;
    }
    if (updateMenuDto.price !== undefined) menu.price = updateMenuDto.price;
    if (updateMenuDto.imageUrl !== undefined) {
      menu.imageUrl = updateMenuDto.imageUrl ?? null;
    }
    if (updateMenuDto.isAvailable !== undefined) {
      menu.isAvailable = updateMenuDto.isAvailable;
    }

    const savedMenu = await this.menusRepository.save(menu);
    return { message: 'Menu updated', data: savedMenu };
  }

  async remove(id: string) {
    const menu = await this.findOneEntity(id);
    await this.menusRepository.softRemove(menu);

    return { message: 'Menu deleted', data: { id } };
  }
}
```

## File: src/orders/dto/create-order-item.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { trimString } from '../../common/transformers/string.transformers';

export class CreateOrderItemDto {
  @ApiProperty({ example: 'd88d55fc-0c2f-48da-9c18-6732a6378db6' })
  @IsUUID()
  menuId!: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiProperty({ example: 'Less ice', required: false })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
```

## File: src/orders/dto/create-order.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreateOrderItemDto } from './create-order-item.dto';

export class CreateOrderDto {
  @ApiProperty({ type: [CreateOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  @ArrayMinSize(1)
  items!: CreateOrderItemDto[];
}
```

## File: src/orders/dto/update-order-status.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { OrderStatus } from '../../common/enums/order-status.enum';

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.COMPLETED })
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}
```

## File: src/orders/order-item.entity.ts
```typescript
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from './order.entity';

@Entity({ name: 'order_items' })
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order!: Order;

  @Column({ name: 'menu_id', type: 'uuid' })
  menuId!: string;

  @Column({ name: 'menu_name_snapshot', type: 'varchar', length: 160 })
  menuNameSnapshot!: string;

  @Column({ name: 'price_snapshot', type: 'integer' })
  priceSnapshot!: number;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({ type: 'integer' })
  subtotal!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes!: string | null;
}
```

## File: src/orders/order.entity.ts
```typescript
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrderStatus } from '../common/enums/order-status.enum';
import { User } from '../users/user.entity';
import { OrderItem } from './order-item.entity';

@Entity({ name: 'orders' })
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'order_number', type: 'varchar', length: 40, unique: true })
  orderNumber!: string;

  @Column({ name: 'cashier_id', type: 'uuid' })
  cashierId!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'cashier_id' })
  cashier!: User;

  @Column({ type: 'integer' })
  subtotal!: number;

  @Column({ name: 'tax_amount', type: 'integer' })
  taxAmount!: number;

  @Column({ name: 'tax_percentage_snapshot', type: 'integer' })
  taxPercentageSnapshot!: number;

  @Column({ type: 'integer' })
  total!: number;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status!: OrderStatus;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items!: OrderItem[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
```

## File: src/orders/orders.controller.ts
```typescript
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtUser } from '../auth/types/jwt-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.CASHIER)
  @ApiOperation({ summary: 'Create order with server-side totals' })
  create(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() cashier: JwtUser,
  ) {
    return this.ordersService.create(createOrderDto, cashier);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.CASHIER)
  @ApiOperation({ summary: 'List orders' })
  findAll(@CurrentUser() user: JwtUser) {
    return this.ordersService.findAll(user);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.CASHIER)
  @ApiOperation({ summary: 'Get order by id' })
  findOne(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.ordersService.findOne(id, user);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update order status' })
  updateStatus(
    @Param('id') id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, updateOrderStatusDto);
  }
}
```

## File: src/orders/orders.module.ts
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MenusModule } from '../menus/menus.module';
import { SettingsModule } from '../settings/settings.module';
import { OrderItem } from './order-item.entity';
import { Order } from './order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem]),
    MenusModule,
    SettingsModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
```

## File: src/orders/orders.service.ts
```typescript
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { JwtUser } from '../auth/types/jwt-user.type';
import { OrderStatus } from '../common/enums/order-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { Menu } from '../menus/menu.entity';
import { Settings } from '../settings/settings.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderItem } from './order-item.entity';
import { Order } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

  async create(createOrderDto: CreateOrderDto, cashier: JwtUser) {
    const order = await this.dataSource.transaction(async (manager) => {
      const menuIds = [
        ...new Set(createOrderDto.items.map((item) => item.menuId)),
      ];
      const menus = await manager.getRepository(Menu).find({
        where: { id: In(menuIds) },
        withDeleted: false,
      });
      const menuById = new Map(menus.map((menu) => [menu.id, menu]));

      if (menuById.size !== menuIds.length) {
        throw new BadRequestException('One or more menu items were not found');
      }

      const unavailableMenu = menus.find((menu) => !menu.isAvailable);

      if (unavailableMenu) {
        throw new BadRequestException(
          `Menu "${unavailableMenu.name}" is not available`,
        );
      }

      const settings = await this.getSettings(manager);
      const subtotal = createOrderDto.items.reduce((sum, item) => {
        const menu = menuById.get(item.menuId)!;
        return sum + menu.price * item.quantity;
      }, 0);
      const taxPercentageSnapshot = settings.taxEnabled
        ? settings.taxPercentage
        : 0;
      const taxAmount = settings.taxEnabled
        ? Math.round((subtotal * settings.taxPercentage) / 100)
        : 0;
      const total = subtotal + taxAmount;

      const savedOrder = await manager.getRepository(Order).save(
        manager.getRepository(Order).create({
          orderNumber: this.generateOrderNumber(),
          cashierId: cashier.id,
          subtotal,
          taxAmount,
          taxPercentageSnapshot,
          total,
          status: OrderStatus.PENDING,
        }),
      );

      const orderItems = createOrderDto.items.map((item) => {
        const menu = menuById.get(item.menuId)!;
        return manager.getRepository(OrderItem).create({
          orderId: savedOrder.id,
          menuId: menu.id,
          menuNameSnapshot: menu.name,
          priceSnapshot: menu.price,
          quantity: item.quantity,
          subtotal: menu.price * item.quantity,
          notes: item.notes || null,
        });
      });

      await manager.getRepository(OrderItem).save(orderItems);

      return manager.getRepository(Order).findOneOrFail({
        where: { id: savedOrder.id },
        relations: { items: true },
      });
    });

    return { message: 'Order created', data: order };
  }

  async findAll(user: JwtUser) {
    const orders = await this.ordersRepository.find({
      where: user.role === UserRole.ADMIN ? {} : { cashierId: user.id },
      relations: { items: true },
      order: { createdAt: 'DESC' },
    });

    return { message: 'Orders retrieved', data: orders };
  }

  async findOne(id: string, user: JwtUser) {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: { items: true },
    });

    if (!order) {
      throw new NotFoundException(`Order with id "${id}" was not found`);
    }

    if (user.role !== UserRole.ADMIN && order.cashierId !== user.id) {
      throw new ForbiddenException('You cannot access this order');
    }

    return { message: 'Order retrieved', data: order };
  }

  async updateStatus(id: string, updateOrderStatusDto: UpdateOrderStatusDto) {
    const order = await this.ordersRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException(`Order with id "${id}" was not found`);
    }

    order.status = updateOrderStatusDto.status;

    const savedOrder = await this.ordersRepository.save(order);
    return { message: 'Order status updated', data: savedOrder };
  }

  private async getSettings(manager: EntityManager): Promise<Settings> {
    const settingsRepository = manager.getRepository(Settings);
    const existingSettings = await settingsRepository.findOne({
      where: {},
      order: { updatedAt: 'DESC' },
    });

    if (existingSettings) {
      return existingSettings;
    }

    return settingsRepository.save(
      settingsRepository.create({ taxEnabled: true, taxPercentage: 11 }),
    );
  }

  private generateOrderNumber(): string {
    return `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;
  }
}
```

## File: src/settings/dto/update-settings.dto.ts
```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class UpdateSettingsDto {
  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  taxEnabled?: boolean;

  @ApiProperty({ example: 11, required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  taxPercentage?: number;
}
```

## File: src/settings/settings.controller.ts
```typescript
import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get settings' })
  getSettings() {
    return this.settingsService.getSettings();
  }

  @Patch()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update settings' })
  update(@Body() updateSettingsDto: UpdateSettingsDto) {
    return this.settingsService.update(updateSettingsDto);
  }
}
```

## File: src/settings/settings.entity.ts
```typescript
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'settings' })
export class Settings {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tax_enabled', type: 'boolean', default: true })
  taxEnabled!: boolean;

  @Column({ name: 'tax_percentage', type: 'integer', default: 11 })
  taxPercentage!: number;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
```

## File: src/settings/settings.module.ts
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SettingsController } from './settings.controller';
import { Settings } from './settings.entity';
import { SettingsService } from './settings.service';

@Module({
  imports: [TypeOrmModule.forFeature([Settings])],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
```

## File: src/settings/settings.service.ts
```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Settings } from './settings.entity';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Settings)
    private readonly settingsRepository: Repository<Settings>,
  ) {}

  async getSettings() {
    const settings = await this.getSettingsEntity();
    return { message: 'Settings retrieved', data: settings };
  }

  async getSettingsEntity(): Promise<Settings> {
    const existingSettings = await this.settingsRepository.findOne({
      where: {},
      order: { updatedAt: 'DESC' },
    });

    if (existingSettings) {
      return existingSettings;
    }

    return this.settingsRepository.save(
      this.settingsRepository.create({ taxEnabled: true, taxPercentage: 11 }),
    );
  }

  async update(updateSettingsDto: UpdateSettingsDto) {
    const settings = await this.getSettingsEntity();

    if (updateSettingsDto.taxEnabled !== undefined) {
      settings.taxEnabled = updateSettingsDto.taxEnabled;
    }
    if (updateSettingsDto.taxPercentage !== undefined) {
      settings.taxPercentage = updateSettingsDto.taxPercentage;
    }

    const savedSettings = await this.settingsRepository.save(settings);
    return { message: 'Settings updated', data: savedSettings };
  }
}
```

## File: src/users/dto/create-user.dto.ts
```typescript
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum';
import {
  trimLowercaseString,
  trimString,
} from '../../common/transformers/string.transformers';

export class CreateUserDto {
  @ApiProperty({ example: 'Admin' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'admin@adakitchen.test' })
  @Transform(trimLowercaseString)
  @IsEmail()
  @MaxLength(180)
  email!: string;

  @ApiProperty({ example: 'password123', minLength: 8 })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CASHIER, required: false })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
```

## File: src/users/dto/update-user.dto.ts
```typescript
import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {}
```

## File: src/users/user.entity.ts
```typescript
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { UserRole } from '../common/enums/user-role.enum';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 180, unique: true, nullable: false })
  email!: string;

  @Exclude()
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: false,
  })
  passwordHash!: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.CASHIER })
  role!: UserRole;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
```

## File: src/users/users.controller.ts
```typescript
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Create user' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @ApiOperation({ summary: 'List users' })
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by id' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user' })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }
}
```

## File: src/users/users.module.ts
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

## File: src/users/users.service.ts
```typescript
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './user.entity';
import { UserRole } from '../common/enums/user-role.enum';

export type UserResponse = Omit<User, 'passwordHash'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto) {
    await this.ensureEmailAvailable(createUserDto.email);

    const user = this.usersRepository.create({
      name: createUserDto.name,
      email: createUserDto.email,
      role: createUserDto.role ?? UserRole.CASHIER,
      passwordHash: await this.hashPassword(createUserDto.password),
    });

    const savedUser = await this.usersRepository.save(user);

    return { message: 'User created', data: this.toResponse(savedUser) };
  }

  async findAll() {
    const users = await this.usersRepository.find({
      order: { createdAt: 'DESC' },
    });
    return {
      message: 'Users retrieved',
      data: users.map((user) => this.toResponse(user)),
    };
  }

  async findOne(id: string) {
    const user = await this.findExisting(id);
    return { message: 'User retrieved', data: this.toResponse(user) };
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.findExisting(id);

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      await this.ensureEmailAvailable(updateUserDto.email);
      user.email = updateUserDto.email;
    }

    if (updateUserDto.name !== undefined) user.name = updateUserDto.name;
    if (updateUserDto.role !== undefined) user.role = updateUserDto.role;
    if (updateUserDto.password !== undefined) {
      user.passwordHash = await this.hashPassword(updateUserDto.password);
    }

    const savedUser = await this.usersRepository.save(user);
    return { message: 'User updated', data: this.toResponse(savedUser) };
  }

  async findActiveById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id, isActive: true } });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  toResponse(user: User): UserResponse {
    const response = { ...user } as UserResponse & { passwordHash?: string };
    delete response.passwordHash;
    return response;
  }

  private async findExisting(id: string): Promise<User> {
    const user = await this.usersRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException(`User with id "${id}" was not found`);
    }

    return user;
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const existingUser = await this.usersRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email is already used');
    }
  }

  private hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, Number(process.env.BCRYPT_ROUNDS ?? 10));
  }
}
```

## File: src/app.controller.spec.ts
```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('should return ok status', () => {
      expect(appController.health()).toEqual({
        message: 'Health check ok',
        data: { status: 'ok' },
      });
    });
  });
});
```

## File: src/app.controller.ts
```typescript
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @ApiOperation({ summary: 'Health check' })
  health() {
    return { message: 'Health check ok', data: { status: 'ok' } };
  }
  @Get('')
  @ApiOperation({ summary: 'Test' })
  hello() {
    return this.appService.getHello();
  }
}
```

## File: src/app.module.ts
```typescript
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { typeOrmModuleOptions } from './config/typeorm.config';
import { MenusModule } from './menus/menus.module';
import { OrdersModule } from './orders/orders.module';
import { SettingsModule } from './settings/settings.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    TypeOrmModule.forRoot(typeOrmModuleOptions),
    AuthModule,
    UsersModule,
    CategoriesModule,
    MenusModule,
    SettingsModule,
    OrdersModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
```

## File: src/app.service.ts
```typescript
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello! Welcome to TobyPOS!';
  }
}
```

## File: src/main.ts
```typescript
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ApiResponseInterceptor } from './common/interceptors/api-response.interceptor';
import 'dotenv/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const reflector = app.get(Reflector);

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(reflector),
    new ApiResponseInterceptor(),
  );
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Ada Kitchen POS API')
    .setDescription('Lightweight POS backend API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(process.env.PORT || process.env.APP_PORT || 5000);
}
void bootstrap();
```
