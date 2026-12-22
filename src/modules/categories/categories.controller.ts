import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CategoriesService } from './categories.service.js';
import { CategoryResponseDto } from './dto/category-response.dto.js';
import {
  categoryIdParamSchema,
  type CreateCategoryDto,
  createCategoryDtoSchema,
} from './dto/create-category.dto.js';
import {
  type UpdateCategoryDto,
  updateCategoryDtoSchema,
} from './dto/update-category.dto.js';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista todas as categorias' })
  @ApiOkResponse({ type: CategoryResponseDto, isArray: true })
  findAll(): Promise<CategoryResponseDto[]> {
    return this.categoriesService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Cria uma categoria' })
  @ApiCreatedResponse({ type: CategoryResponseDto })
  create(
    @Body({ schema: createCategoryDtoSchema }) body: CreateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.create(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualiza uma categoria' })
  @ApiOkResponse({ type: CategoryResponseDto })
  update(
    @Param('id', { schema: categoryIdParamSchema }) id: string,
    @Body({ schema: updateCategoryDtoSchema }) body: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove uma categoria sem gastos vinculados' })
  @ApiNoContentResponse()
  remove(@Param('id', { schema: categoryIdParamSchema }) id: string): Promise<void> {
    return this.categoriesService.remove(id);
  }
}
