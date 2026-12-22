import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  isPgForeignKeyViolation,
  isPgUniqueViolation,
} from '../../common/errors/pg-errors.js';
import type { CategoryResponseDto } from './dto/category-response.dto.js';
import type { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UpdateCategoryDto } from './dto/update-category.dto.js';
import { CategoryMapper } from './mappers/category.mapper.js';
import { CategoriesRepository } from './repositories/categories.repository.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  async findAll(): Promise<CategoryResponseDto[]> {
    const rows = await this.categoriesRepository.findAllOrdered();
    return CategoryMapper.toResponseDtoList(rows);
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    try {
      const created = await this.categoriesRepository.createAndSave(dto);
      return CategoryMapper.toResponseDto(created);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictException('Category name already exists');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateCategoryDto): Promise<CategoryResponseDto> {
    try {
      const updated = await this.categoriesRepository.updateById(id, dto);
      if (!updated) {
        throw new NotFoundException('Category not found');
      }
      return CategoryMapper.toResponseDto(updated);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictException('Category name already exists');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      const deleted = await this.categoriesRepository.deleteById(id);
      if (!deleted) {
        throw new NotFoundException('Category not found');
      }
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        throw new ConflictException('Cannot delete category with existing expenses');
      }
      throw error;
    }
  }
}
