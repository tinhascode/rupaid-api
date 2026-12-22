import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  isPgForeignKeyViolation,
  isPgUniqueViolation,
} from '../../common/errors/pg-errors.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.schemas.js';
import { Category } from './entities/category.entity.js';

export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
  monthlyLimitCents: number | null;
}

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  async findAll(): Promise<CategoryResponse[]> {
    const rows = await this.categories.find({ order: { name: 'ASC' } });
    return rows.map((row) => this.toResponse(row));
  }

  async create(input: CreateCategoryInput): Promise<CategoryResponse> {
    try {
      const created = await this.categories.save(
        this.categories.create({
          name: input.name,
          color: input.color,
          monthlyLimitCents: input.monthlyLimitCents ?? null,
        }),
      );
      return this.toResponse(created);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictException('Category name already exists');
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateCategoryInput): Promise<CategoryResponse> {
    try {
      const result = await this.categories.update({ id }, input);
      if (!result.affected) {
        throw new NotFoundException('Category not found');
      }
      const updated = await this.categories.findOneBy({ id });
      if (!updated) {
        throw new NotFoundException('Category not found');
      }
      return this.toResponse(updated);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictException('Category name already exists');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      const result = await this.categories.delete({ id });
      if (!result.affected) {
        throw new NotFoundException('Category not found');
      }
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        throw new ConflictException('Cannot delete category with existing expenses');
      }
      throw error;
    }
  }

  private toResponse(category: Category): CategoryResponse {
    return {
      id: category.id,
      name: category.name,
      color: category.color,
      monthlyLimitCents: category.monthlyLimitCents,
    };
  }
}
