import { notFound } from 'next/navigation';
import { isValidAdminSlug } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function SecretAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ adminSlug: string }>;
}) {
  const { adminSlug } = await params;
  if (!isValidAdminSlug(adminSlug)) {
    notFound();
  }

  return <>{children}</>;
}
