import mongoose from 'mongoose';

const DailyVisits = mongoose.model('DailyVisits', new mongoose.Schema({
  _id: String,
  visits: Number
}));

const dateKey = date => date.toISOString().slice(0, 10);

export async function recordVisit(req, res) {
  if (!['/', '/resume'].includes(req.body?.path)) {
    return res.status(400).json({ message: 'Unknown public page.' });
  }

  const filter = { _id: dateKey(new Date()) };
  const increment = { $inc: { visits: 1 } };
  try {
    await DailyVisits.updateOne(filter, increment, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    await DailyVisits.updateOne(filter, increment);
  }
  res.sendStatus(204);
}

export async function getVisits(req, res) {
  const now = new Date();
  const days = Array.from({ length: 30 }, (_, index) =>
    dateKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29 + index)))
  );
  const today = days.at(-1);
  const [stats] = await DailyVisits.aggregate([
    { $match: { _id: { $lte: today } } },
    { $facet: {
      total: [{ $group: { _id: null, visits: { $sum: '$visits' } } }],
      recent: [{ $match: { _id: { $gte: days[0] } } }]
    } }
  ]);
  const counts = new Map(stats.recent.map(entry => [entry._id, entry.visits]));
  const daily = days.map(date => ({ date, visits: counts.get(date) ?? 0 }));

  res.json({
    total: stats.total[0]?.visits ?? 0,
    today: daily.at(-1).visits,
    last30Days: daily.reduce((sum, day) => sum + day.visits, 0),
    daily: daily.slice(-7)
  });
}
