import fs from 'fs/promises';
import path from 'path';

class FileService {
  async deleteFile(filePath: string): Promise<void> {
    try {
      const fullPath = path.join(process.cwd(), filePath);
      await fs.unlink(fullPath);
    } catch (error) {
      console.error('Error deleting file:', error);
    }
  }

  async deleteFiles(filePaths: string[]): Promise<void> {
    await Promise.all(filePaths.map(filePath => this.deleteFile(filePath)));
  }

  getFileUrl(filename: string): string {
    return `${process.env.SERVER_URL || 'http://localhost:4000'}/uploads/${filename}`;
  }
}

export const fileService = new FileService();