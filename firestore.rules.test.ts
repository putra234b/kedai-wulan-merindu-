/**
 * Security Rules Specification Verification Tests
 * Run against Firebase Local Emulator Suite when @firebase/rules-unit-testing is available.
 */
import { readFileSync } from 'node:fs';

export const SECURITY_DENY_CASES = [
  { id: 1, name: 'Self-privilege escalation on /staff', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified bootstrap owner email spoof', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Non-password OAuth provider token on /orders and /staff', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'UID mismatch against pinned /staff/{slug}.uid', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Owner self-demotion, self-deactivation, or self-delete', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Anonymous list on /orders', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Anonymous get on /orders/{id}', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Anonymous list on /order_status', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Unbounded anonymous list on /categories', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Forged pre-paid order create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Shadow field injection on /orders and /menu_items', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Kitchen modifying total/paymentStatus', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Kitchen reading /transactions', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Cashier tampering /menu_items price', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Kitchen reopening SELESAI order', expected: 'PERMISSION_DENIED' },
  { id: 16, name: 'ID poisoning and backdated createdAt', expected: 'PERMISSION_DENIED' },
] as const;

export function loadRulesSource(): string {
  return readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
}
