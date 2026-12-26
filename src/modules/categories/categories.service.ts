import { Injectable, Logger } from '@nestjs/common';
import type { CategoryResponseDto } from './dto/category-response.dto.js';
import { CategoryMapper } from './mappers/category.mapper.js';
import { CategoriesRepository } from './repositories/categories.repository.js';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  async findAll(): Promise<CategoryResponseDto[]> {
    const rows = await this.categoriesRepository.findAllOrdered();
    this.logger.debug('Listed categories', { count: rows.length });
    return CategoryMapper.toResponseDtoList(rows);
  }
}
