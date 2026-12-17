import fs from 'fs/promises';
import path from 'path';
import { DatabaseSchema } from '../models';

const DEFAULT_DB: DatabaseSchema = {
  vehicles: [],
  users: [],
  bookings: [],
};

/**
 * Low-level JSON file storage engine for backend/data/db.json.
 * Uses an async promise queue to serialize writes safely.
 */
export class JsonDatabase {
  private readonly filePath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath?: string) {
    this.filePath =
      filePath ?? path.resolve(__dirname, '..', '..', 'data', 'db.json');
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public async read(): Promise<DatabaseSchema> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      if (!raw.trim()) {
        return structuredClone(DEFAULT_DB);
      }
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      return {
        vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : [],
        users: Array.isArray(parsed.users) ? parsed.users : [],
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      };
    } catch (err: unknown) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code === 'ENOENT') {
        await this.write(structuredClone(DEFAULT_DB));
        return structuredClone(DEFAULT_DB);
      }
      throw err;
    }
  }

  public async write(data: DatabaseSchema): Promise<void> {
    this.writeQueue = this.writeQueue.then(async () => {
      const dir = path.dirname(this.filePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf-8');
    });
    return this.writeQueue;
  }
}
