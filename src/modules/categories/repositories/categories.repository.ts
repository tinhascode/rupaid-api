import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../entities/category.entity.js';

@Injectable()
export class CategoriesRepository {
  private readonly logger = new Logger(CategoriesRepository.name);

  constructor(
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  findAllOrdered(): Promise<Category[]> {
    this.logger.debug('Querying all categories ordered by name');
    return this.categories.find({ order: { name: 'ASC' } });
  }
}
