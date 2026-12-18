import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function objectId(value: unknown) {
  if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) return null;
  return new mongoose.Types.ObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid activity');
  const body = input as Record<string, unknown>;
  const userId = objectId(body.userId);
  const teamId = objectId(body.teamId);
  if (!userId || !teamId) throw httpError(400, 'A valid userId and teamId are required');
  const type = typeof body.type === 'string' ? body.type.trim() : '';
  const minutes = typeof body.minutes === 'number' ? body.minutes : Number(body.minutes);
  if (!type || !Number.isFinite(minutes) || minutes < 1) throw httpError(400, 'Type and positive minutes are required');

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError(404, 'User or team not found');
  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid team');
  const body = input as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const mascot = typeof body.mascot === 'string' ? body.mascot.trim() : '';
  if (!name) throw httpError(400, 'Team name is required');

  const memberIds: mongoose.Types.ObjectId[] = [];
  if (Array.isArray(body.members)) {
    for (const member of body.members) {
      const memberId = objectId(member);
      if (!memberId) throw httpError(400, 'Invalid team member id');
      memberIds.push(memberId);
    }
  }
  if (memberIds.length > 0) {
    const count = await User.countDocuments({ _id: { $in: memberIds } });
    if (count !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }
  const team = await Team.create({ name, mascot, members: memberIds });
  if (memberIds.length > 0) {
    await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  }
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1 } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((total) => total._id) } }).lean();
  const teamById = new Map(teams.map((team) => [team._id.toString(), team]));
  return totals.flatMap((total, index) => {
    const team = teamById.get(total._id.toString());
    return team ? [{ teamName: team.name, totalPoints: total.totalPoints, rank: index + 1 }] : [];
  });
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase().replace(/%40/g, '@') });
  if (!user) throw httpError(404, 'User not found');
  const recent = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus: Record<string, string> = { run: 'endurance', cycle: 'endurance', walk: 'mobility', strength: 'strength' };
  const focus = (recent?.type && activityFocus[String(recent.type).toLowerCase()])
    ?? (user.fitnessGoal ? String(user.fitnessGoal).toLowerCase() : '');
  const workouts = await Workout.find(focus ? { focus } : {}).lean();
  if (workouts.length === 0) {
    const fallback = await Workout.find().lean();
    if (fallback.length === 0) return [];
    return fallback.map((workout) => ({ ...workout, reason: `Based on ${user.fitnessGoal || 'your activity pattern'}` }));
  }
  const reason = recent?.type
    ? `Based on your recent ${recent.type} activity`
    : `Based on your ${user.fitnessGoal} goal`;
  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
