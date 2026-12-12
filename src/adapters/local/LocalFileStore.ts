import { mkdirSync, existsSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import type { FileStore } from '../../core/adapters/FileStore';

export class LocalFileStore implements FileStore {
  constructor(private basePath: string) {
    mkdirSync(basePath, { recursive: true });
  }

  private filePath(key: string): string {
    return join(this.basePath, key);
  }

  async put(key: string, content: Buffer): Promise<void> {
    const path = this.filePath(key);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }

  async get(key: string): Promise<Buffer | null> {
    const path = this.filePath(key);
    if (!existsSync(path)) return null;
    return readFileSync(path);
  }

  async exists(key: string): Promise<boolean> {
    return existsSync(this.filePath(key));
  }

  async delete(key: string): Promise<void> {
    const path = this.filePath(key);
    if (existsSync(path)) unlinkSync(path);
  }
}
