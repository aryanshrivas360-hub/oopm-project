import { Identifiable } from '../models/types';

/**
 * Generic Repository interface demonstrating compile-time polymorphism (generics)
 * and decoupling domain services from storage mechanics.
 */
export interface Repository<T extends Identifiable> {
  findAll(): Promise<T[]>;
  findById(id: string): Promise<T | null>;
  save(entity: T): Promise<T>;
  update(entity: T): Promise<T>;
  delete(id: string): Promise<boolean>;
  exists(id: string): Promise<boolean>;
}
