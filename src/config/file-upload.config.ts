import { registerAs } from '@nestjs/config';

export default registerAs('fileUpload', () => ({
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB по умолчанию
  uploadPath: process.env.UPLOAD_PATH || './uploads',
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ],
  imageSizes: {
    thumbnail: { width: 150, height: 150 },
    medium: { width: 400, height: 400 },
    large: { width: 800, height: 800 },
  },
}));
