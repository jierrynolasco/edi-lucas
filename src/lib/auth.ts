import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function isAdminAuthorized(request: NextRequest): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) return false;

  const provided = request.headers.get('x-admin-password');
  if (!provided) return false;

  // Hash both values before timingSafeEqual so password length is never leaked.
  return crypto.timingSafeEqual(sha256(adminPassword), sha256(provided));
}
