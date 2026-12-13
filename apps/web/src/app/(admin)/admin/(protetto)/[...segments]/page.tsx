import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import AdminCatalogue from '../catalogo/view';
import AdminProductEdit from '../catalogo/[slug]/view';
import AdminCollections from '../collezioni/view';
import AdminContent from '../contenuti/view';
import AdminSettings from '../impostazioni/view';
import AdminMessages from '../messaggi/view';
import AdminRequests from '../richieste/view';
import AdminRequestDetail from '../richieste/[id]/view';

/**
 * Single entry point for the protected admin sections.
 *
 * The Vercel Hobby plan allows 12 serverless functions per deployment, so the
 * eight admin sections share this page. Each section is the original page
 * component, now a plain module under its own folder.
 */
export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
type ViewProps = {
  params: Promise<{ [key: string]: string }>;
  searchParams: SearchParams;
};
type View = (props: ViewProps) => Promise<ReactNode>;

const listViews: Record<string, View> = {
  catalogo: AdminCatalogue as unknown as View,
  collezioni: AdminCollections as unknown as View,
  contenuti: AdminContent as unknown as View,
  impostazioni: AdminSettings as unknown as View,
  messaggi: AdminMessages as unknown as View,
  richieste: AdminRequests as unknown as View,
};

export default async function AdminSection({
  params,
  searchParams,
}: {
  params: Promise<{ segments: string[] }>;
  searchParams: SearchParams;
}) {
  const { segments } = await params;
  const section = segments[0] ?? '';
  const slug = segments[1] ?? '';

  if (segments.length === 1) {
    const View = listViews[section];
    if (!View) notFound();
    return <View params={Promise.resolve({})} searchParams={searchParams} />;
  }

  if (segments.length === 2 && section === 'catalogo') {
    const ProductEdit = AdminProductEdit as unknown as View;
    return <ProductEdit params={Promise.resolve({ slug })} searchParams={searchParams} />;
  }

  if (segments.length === 2 && section === 'richieste') {
    const RequestDetail = AdminRequestDetail as unknown as View;
    return <RequestDetail params={Promise.resolve({ id: slug })} searchParams={searchParams} />;
  }

  notFound();
}
