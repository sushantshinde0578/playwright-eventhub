import type { Credentials } from '@/schemas';
import { uniqueId } from '../faker';

/** Brand-new credentials that satisfy the registration password policy. */
export function buildNewUser(): Credentials {
  return {
    email: `pw.new.${uniqueId(10).toLowerCase()}@example.com`,
    password: `Pw!${uniqueId(6)}9a`,
  };
}
