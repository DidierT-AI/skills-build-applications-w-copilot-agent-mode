import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard').then((data) => active && setEntries(data.leaderboard)).catch(() => active && setError(true));
    return () => { active = false; };
  }, []);
  if (error) return <CapabilityCard title="Leaderboard" description="Compare team point totals." error="Unable to load leaderboard" />;
  if (entries === null) return <CapabilityCard title="Leaderboard" description="Compare team point totals." loading />;
  if (entries.length === 0) return <CapabilityCard title="Leaderboard" description="Compare team point totals." empty="No leaderboard rankings yet" />;
  return <section className="card h-100"><div className="card-body"><h2 className="h4">Leaderboard</h2><p>Compare team point totals.</p><ol className="list-group list-group-numbered">{entries.map((entry) => <li className="list-group-item d-flex justify-content-between" key={entry.rank}><span>{entry.teamName}</span><span>{entry.totalPoints}</span></li>)}</ol></div></section>;
}
