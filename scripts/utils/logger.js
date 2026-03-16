import winston from 'winston';
import { mkdirSync } from 'fs';
import path from 'path';

const logDir = path.resolve('logs');
mkdirSync(logDir, { recursive: true });

const today = new Date().toISOString().slice(0, 10);

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({
      filename: path.join(logDir, `${today}.log`)
    })
  ]
});

export default logger;
