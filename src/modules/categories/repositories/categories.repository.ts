import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreateCategoryDto } from '../dto/create-category.dto.js';
import type { UpdateCategoryDto } from '../dto/update-category.dto.js';
import { Category } from '../entities/category.entity.js';

@Injectable()
export class CategoriesRepository {
  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  findAllOrdered(): Promise<Category[]> {
    return this.categories.find({ order: { name: 'ASC' } });
  }

  createAndSave(dto: CreateCategoryDto): Promise<Category> {
    return this.categories.save(
      this.categories.create({
        name: dto.name,
        color: dto.color,
        monthlyLimitCents: dto.monthlyLimitCents ?? null,
      }),
    );
  }

  async updateById(id: string, dto: UpdateCategoryDto): Promise<Category | null> {
    const result = await this.categories.update({ id }, dto);
    if (!result.affected) return null;
    return this.categories.findOneBy({ id });
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.categories.delete({ id });
    return Boolean(result.affected);
  }
}
