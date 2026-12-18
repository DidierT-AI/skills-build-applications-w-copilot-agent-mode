import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams').then((data) => active && setTeams(data.teams)).catch(() => active && setError(true));
    return () => { active = false; };
  }, []);
  if (error) return <CapabilityCard title="Teams" description="Manage teams and members." error="Unable to load teams" />;
  if (teams === null) return <CapabilityCard title="Teams" description="Manage teams and members." loading />;
  if (teams.length === 0) return <CapabilityCard title="Teams" description="Manage teams and members." empty="No teams yet" />;
  return <section className="card h-100"><div className="card-body"><h2 className="h4">Teams</h2><p>Manage teams and members.</p><ul className="list-group">{teams.map((team, index) => <li className="list-group-item" key={index}>{team.name}{team.members?.length ? ` (${team.members.length} members)` : ''}</li>)}</ul></div></section>;
}
