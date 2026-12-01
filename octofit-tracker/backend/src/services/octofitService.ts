import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function HttpError(message: string, status: number) {
  const error = new Error(message);
  (error as any).status = status;
  return error;
}

function isValidObjectId(id: unknown): boolean {
  if (typeof id !== 'string') return false;
  return mongoose.Types.ObjectId.isValid(id);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = input as any;
  
  if (!body || typeof body !== 'object') {
    throw HttpError('Invalid request body', 400);
  }
  
  const { userId, teamId, type, minutes } = body;
  
  if (!userId || !teamId || !type || minutes === undefined) {
    throw HttpError('Missing required fields: userId, teamId, type, minutes', 400);
  }
  
  if (!isValidObjectId(userId)) {
    throw HttpError('Invalid userId format', 400);
  }
  
  if (!isValidObjectId(teamId)) {
    throw HttpError('Invalid teamId format', 400);
  }
  
  const user = await User.findById(userId);
  if (!user) {
    throw HttpError('User not found', 404);
  }
  
  const team = await Team.findById(teamId);
  if (!team) {
    throw HttpError('Team not found', 404);
  }
  
  const points = minutes * 1;
  const activity = new Activity({
    user: userId,
    team: teamId,
    type,
    minutes,
    points,
    occurredAt: new Date(),
  });
  
  await activity.save();
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = input as any;
  
  if (!body || typeof body !== 'object') {
    throw HttpError('Invalid request body', 400);
  }
  
  const { name, mascot, members = [] } = body;
  
  if (!name || !mascot) {
    throw HttpError('Missing required fields: name, mascot', 400);
  }
  
  const team = new Team({
    name,
    mascot,
    members: members || [],
  });
  
  await team.save();
  return team.toObject();
}

export async function getLeaderboard() {
  const activities = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'teamData',
      },
    },
    {
      $unwind: '$teamData',
    },
    {
      $sort: { totalPoints: -1 },
    },
  ]);
  
  return activities.map((entry, index) => ({
    teamName: entry.teamData.name,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const decodedEmail = decodeURIComponent(userEmail);
  
  const user = await User.findOne({ email: decodedEmail });
  if (!user) {
    throw HttpError('User not found', 404);
  }
  
  const userActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 });
  
  let suggestedFocus = user.fitnessGoal || 'endurance';
  let reason = `Based on ${user.fitnessGoal || 'endurance'} goal`;
  
  if (userActivities.length > 0) {
    const recentType = userActivities[0].type;
    if (recentType === 'run') {
      suggestedFocus = 'endurance';
      reason = `Based on recent run activity`;
    } else if (recentType === 'strength') {
      suggestedFocus = 'strength';
      reason = `Based on recent strength activity`;
    } else {
      reason = `Based on recent activity pattern`;
    }
  }
  
  const workouts = await Workout.find({ focus: suggestedFocus }).lean();
  
  if (workouts.length > 0) {
    return workouts.map((workout) => ({
      ...workout,
      reason,
    }));
  }
  
  const allWorkouts = await Workout.find().lean();
  return allWorkouts.slice(0, 1).map((workout) => ({
    ...workout,
    reason,
  }));
}

export { User };
