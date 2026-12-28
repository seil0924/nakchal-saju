import React from 'react';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/supabase/server';
import { getVisitors } from '@/lib/admin-visitors';
import VisitorsReport, { type Filters } from './VisitorsReport';
import './visitors.css';
import '../blog/blog.css';

export const dynamic = 'force-dynamic';

export default async function VisitorsPage({searchParams}:{searchParams:Filters}) {
  if (!(await isAdmin())) redirect('/');
  const days = searchParams.days === '1' ? 1 : searchParams.days === '28' ? 28 : 7;
  const data = await getVisitors(days);
  return <VisitorsReport data={data} days={days} filters={searchParams} />;
}
