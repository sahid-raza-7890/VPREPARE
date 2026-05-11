/**
 * VPREPARE Admin Configuration
 * 
 * Only emails listed here can see and access the Admin Panel.
 * All other users will never see the admin navigation item.
 */

const ADMIN_EMAILS: string[] = [
  'vprepre131656@gmail.com',
];

/**
 * Check if a given email has admin privileges.
 * Case-insensitive comparison.
 */
export function isUserAdmin(email: string | null | undefined): boolean {
  // Development Bypass
  if (import.meta.env.VITE_ENABLE_TEST_MODE === 'true') return true;
  
  if (!email) return false;
  return ADMIN_EMAILS.some(
    (adminEmail) => adminEmail.toLowerCase() === email.toLowerCase()
  );
}
