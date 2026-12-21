import { cronJob } from '@/lib/server/api';
import { rollUpVisits } from '@/lib/server/visits';

export const maxDuration = 300;

// Run daily, just after midnight UTC (see vercel.json): adds the collected
// visits and clicks to the database.
export const GET = cronJob(async () => ({ visits: await rollUpVisits() }), {
  failure: 'Counting failed',
  log: 'Adding up visits failed:',
});
