// lib/hash.ts
import { createHash } from 'crypto';

export function hashIP(ip: string): string {
  return createHash('sha256').update(ip + (process.env.NEXTAUTH_SECRET ?? 'salt')).digest('hex').slice(0, 16);
}

export function getClientIP(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const real = request.headers.get('x-real-ip');
  return forwarded?.split(',')[0]?.trim() ?? real ?? '127.0.0.1';
}
