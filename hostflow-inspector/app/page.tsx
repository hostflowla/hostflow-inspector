'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '../lib/supabaseBrowser';

export default function Page() {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { data } = await supabaseBrowser.auth.getSession();
      if (data.session) router.replace('/jobs');
      else router.replace('/login');
    })();
  }, [router]);

  return <div className="container"><div className="card">Loading…</div></div>;
}
