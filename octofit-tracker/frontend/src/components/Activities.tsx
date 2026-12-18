import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => active && setActivities(data.activities))
      .catch(() => active && setError(true));
    return () => { active = false; };
  }, []);

  if (error) return <CapabilityCard title="Activities" description="Track student activity minutes and points." error="Unable to load activities" />;
  if (activities === null) return <CapabilityCard title="Activities" description="Track student activity minutes and points." loading />;
  if (activities.length === 0) return <CapabilityCard title="Activities" description="Track student activity minutes and points." empty="No activities yet" />;
  return <section className="card h-100"><div className="card-body"><h2 className="h4">Activities</h2><p>Track student activity minutes and points.</p><ul className="list-group">{activities.map((activity, index) => <li className="list-group-item" key={index}>{activity.type} - {activity.minutes} minutes ({activity.points} points)</li>)}</ul></div></section>;
}
