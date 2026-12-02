export const ADMIN_SESSION_COOKIE = 'combo_admin_session';

export function getAdminRouteSlug(): string {
  return process.env.ADMIN_ROUTE_SLUG || 'ops-combo-94x';
}

export function isValidAdminSlug(slug: string): boolean {
  const expected = getAdminRouteSlug();
  return Boolean(expected) && slug === expected;
}
