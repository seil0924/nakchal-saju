import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/supabase/server';
import { getVisitors } from '@/lib/admin-visitors';
import BlogReport, {type Filters} from './BlogReport';
import '../visitors/visitors.css';
import './blog.css';

export const dynamic = 'force-dynamic';
export default async function BlogPage({searchParams}:{searchParams:Filters}) {
  if (!(await isAdmin())) redirect('/');
  const days=searchParams.days==='1'?1:searchParams.days==='28'?28:7;
  return <BlogReport days={days} filters={searchParams} data={await getVisitors(days)} />;
}
