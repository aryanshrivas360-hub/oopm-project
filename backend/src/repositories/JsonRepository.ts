import { ResourceNotFoundException } from '../exceptions';
import { Repository } from '../interfaces';
import { DatabaseSchema, Identifiable } from '../models';
import { JsonDatabase } from './JsonDatabase';

export type CollectionKey = keyof DatabaseSchema;

/**
 * Generic Repository Pattern implementation backed by JSON file persistence.
 * Demonstrates compile-time generics (<T extends Identifiable>) and clean separation
 * between domain models and JSON serialization.
 */
export class JsonRepository<T extends Identifiable> implements Repository<T> {
  private readonly db: JsonDatabase;
  private readonly collection: CollectionKey;
  private readonly resourceName: string;

  constructor(db: JsonDatabase, collection: CollectionKey, resourceName: string) {
    this.db = db;
    this.collection = collection;
    this.resourceName = resourceName;
  }

  private async readCollection(): Promise<T[]> {
    const schema = await this.db.read();
    return schema[this.collection] as unknown as T[];
  }

  private async writeCollection(items: T[]): Promise<void> {
    const schema = await this.db.read();
    (schema[this.collection] as unknown as T[]) = items;
    await this.db.write(schema);
  }

  public async findAll(): Promise<T[]> {
    const items = await this.readCollection();
    return items.map((item) => structuredClone(item));
  }

  public async findById(id: string): Promise<T | null> {
    const items = await this.readCollection();
    const found = items.find((item) => item.id === id);
    return found ? structuredClone(found) : null;
  }

  public async exists(id: string): Promise<boolean> {
    const items = await this.readCollection();
    return items.some((item) => item.id === id);
  }

  public async save(entity: T): Promise<T> {
    const items = await this.readCollection();
    const clone = structuredClone(entity);
    items.push(clone);
    await this.writeCollection(items);
    return structuredClone(clone);
  }

  public async update(entity: T): Promise<T> {
    const items = await this.readCollection();
    const index = items.findIndex((item) => item.id === entity.id);
    if (index === -1) {
      throw new ResourceNotFoundException(this.resourceName, entity.id);
    }
    const clone = structuredClone(entity);
    items[index] = clone;
    await this.writeCollection(items);
    return structuredClone(clone);
  }

  public async delete(id: string): Promise<boolean> {
    const items = await this.readCollection();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) {
      return false;
    }
    await this.writeCollection(next);
    return true;
  }
}
