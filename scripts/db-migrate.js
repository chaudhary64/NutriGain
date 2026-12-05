/**
 * Database migrations.
 *
 * Idempotent, so it is safe to run on every deploy. Each step reports what it
 * found and only writes when something is left to do.
 *
 *   npm run db:migrate           apply
 *   npm run db:migrate -- --dry-run   report only
 *
 * Steps
 *   1. UserExerciseData: rename the legacy userId/exerciseId fields to the
 *      user/exercise names every other schema uses, and move the unique index
 *      to the new pair.
 *   2. UserExerciseData: unset the pre-numeric warmUp/working fields.
 *   3. WorkoutSession: unset the unused notes field.
 *
 * The environment is loaded by the npm script (--env-file-if-exists), so the
 * connection targets the same database as the app: MONGODB_DB first, then the
 * database named in MONGODB_URI, then the project default.
 */
import mongoose from "mongoose";
import { resolveDbName } from "../lib/db/db-name.js";
import UserExerciseData from "../models/UserExerciseData.js";
import WorkoutSession from "../models/WorkoutSession.js";

const apply = !process.argv.includes("--dry-run");
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error(
    "MONGODB_URI is not set. Copy .env.example to .env.local, or export it.",
  );
  process.exit(1);
}

const dbName = resolveDbName(uri);
const log = (message) => console.log(message);

/* Index creation is part of this migration and must happen in a known order,
   so Mongoose's automatic build is disabled for this connection. */
await mongoose.connect(uri, { dbName, autoIndex: false });

const userExerciseData = mongoose.connection.collection(
  UserExerciseData.collection.collectionName,
);
const workoutSessions = mongoose.connection.collection(
  WorkoutSession.collection.collectionName,
);

log(`Database: ${dbName}`);
log(`Mode: ${apply ? "apply" : "dry run"}\n`);

/* --------------------------------------------------------------------------
   1. Rename the legacy key fields and move the unique index
   -------------------------------------------------------------------------- */

const legacyKeys = await userExerciseData.countDocuments({
  $or: [{ userId: { $exists: true } }, { exerciseId: { $exists: true } }],
});

log(`UserExerciseData: ${legacyKeys} document(s) with legacy key fields.`);

/* The old unique index must go before the rename: while a document is
   half-updated (new user, old exercise or vice versa) it can look like a
   duplicate of another, and Mongo would abort the update. The new index is
   created at the end of this section. */
const indexesBefore = await userExerciseData.indexes();
const legacyIndex = indexesBefore.find(
  (index) => index.name === "userId_1_exerciseId_1",
);

if (legacyIndex && apply) {
  await userExerciseData.dropIndex("userId_1_exerciseId_1");
  log("  dropped legacy index userId_1_exerciseId_1 before the rename.");
} else if (legacyIndex) {
  log("  would drop legacy index userId_1_exerciseId_1 before the rename.");
}

if (legacyKeys > 0 && apply) {
  // Pipeline updates copy then unset, which is safe on partially migrated
  // documents where the target field already exists.
  await userExerciseData.updateMany({ userId: { $exists: true } }, [
    { $set: { user: "$userId" } },
    { $unset: "userId" },
  ]);
  await userExerciseData.updateMany({ exerciseId: { $exists: true } }, [
    { $set: { exercise: "$exerciseId" } },
    { $unset: "exerciseId" },
  ]);
  log("  renamed userId -> user and exerciseId -> exercise.");
}

/* A document can name its references through either pair, so "incomplete" is
   true only when neither the new nor the legacy field is present. This also
   gives the right answer in a dry run, before the rename has happened. */
const incomplete = await userExerciseData.countDocuments({
  $or: [
    {
      $and: [
        { user: { $exists: false } },
        { userId: { $exists: false } },
      ],
    },
    {
      $and: [
        { exercise: { $exists: false } },
        { exerciseId: { $exists: false } },
      ],
    },
  ],
});

if (incomplete > 0) {
  log(
    `  WARNING: ${incomplete} document(s) have no user or exercise reference; left untouched.`,
  );
}

const duplicatePairs = await userExerciseData
  .aggregate([
    {
      $addFields: {
        refUser: { $ifNull: ["$user", "$userId"] },
        refExercise: { $ifNull: ["$exercise", "$exerciseId"] },
      },
    },
    {
      $group: {
        _id: { user: "$refUser", exercise: "$refExercise" },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ])
  .toArray();

let duplicates = [];

if (duplicatePairs.length > 0 && apply) {
  /* Merging is deterministic: the newest document survives, keeping the
     highest PR and the newest PR date across the pair. Runs only when the old
     unique index was missing, so normally there is nothing to merge. */
  for (const pair of duplicatePairs) {
    const docs = await userExerciseData
      .find({
        $or: [
          { user: pair._id.user, exercise: pair._id.exercise },
          {
            userId: pair._id.user,
            exerciseId: pair._id.exercise,
          },
        ],
      })
      .toArray();

    const newest = [...docs].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt || 0) -
        new Date(a.updatedAt || a.createdAt || 0),
    )[0];

    const prWeight = Math.max(
      ...docs.map((doc) => doc.prWeight ?? -1),
    );
    const lastPRDate = docs
      .map((doc) => doc.lastPRDate || "")
      .sort()
      .pop();
    const setsFrom = docs.find(
      (doc) => (doc.warmUpSets || []).length || (doc.workingSets || []).length,
    );

    await userExerciseData.updateOne(
      { _id: newest._id },
      {
        $set: {
          user: pair._id.user,
          exercise: pair._id.exercise,
          prWeight: prWeight >= 0 ? prWeight : undefined,
          lastPRDate: lastPRDate || "",
          warmUpSets: newest.warmUpSets || setsFrom?.warmUpSets || [],
          workingSets: newest.workingSets || setsFrom?.workingSets || [],
          updatedAt: new Date(),
        },
      },
    );

    const stale = docs
      .filter((doc) => String(doc._id) !== String(newest._id))
      .map((doc) => doc._id);

    if (stale.length > 0) {
      await userExerciseData.deleteMany({ _id: { $in: stale } });
    }
    duplicates.push(pair);
    log(
      `  merged ${stale.length} duplicate(s) for one user/exercise pair; kept the newest record.`,
    );
  }

  if (duplicates.length > 0) {
    log(`  merged ${duplicates.length} duplicate pair(s).`);
  }
}

const indexes = await userExerciseData.indexes();
const hasLegacyIndex = indexes.some(
  (index) => index.name === "userId_1_exerciseId_1",
);
const hasNewIndex = indexes.some((index) => index.name === "user_1_exercise_1");

if (apply) {
  duplicates = await userExerciseData
    .aggregate([
      {
        $group: {
          _id: { user: "$user", exercise: "$exercise" },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();
}

if (apply && duplicates.length > 0) {
  log(
    `  WARNING: ${duplicates.length} duplicate user/exercise pair(s) remain; the unique index was not created.`,
  );
} else if (!apply && duplicatePairs.length > 0) {
  log(
    `  ${duplicatePairs.length} duplicate pair(s) would be merged before the unique index is created.`,
  );
} else if (apply) {
  if (!hasNewIndex) {
    await userExerciseData.createIndex(
      { user: 1, exercise: 1 },
      { unique: true, name: "user_1_exercise_1" },
    );
    log("  created unique index user_1_exercise_1.");
  }
} else if (hasLegacyIndex || !hasNewIndex) {
  log(
    `  would ${hasNewIndex ? "keep" : "create"} user_1_exercise_1 and ${hasLegacyIndex ? "drop" : "leave"} userId_1_exerciseId_1.`,
  );
}

/* --------------------------------------------------------------------------
   2. Remove the pre-numeric set fields
   -------------------------------------------------------------------------- */

const legacySets = await userExerciseData.countDocuments({
  $or: [{ warmUp: { $exists: true } }, { working: { $exists: true } }],
});

log(
  `UserExerciseData: ${legacySets} document(s) with legacy warmUp/working fields.`,
);

if (legacySets > 0 && apply) {
  await userExerciseData.updateMany(
    { $or: [{ warmUp: { $exists: true } }, { working: { $exists: true } }] },
    { $unset: { warmUp: "", working: "" } },
  );
  log("  removed warmUp/working.");
}

/* --------------------------------------------------------------------------
   3. Remove the unused workout-session notes
   -------------------------------------------------------------------------- */

const legacyNotes = await workoutSessions.countDocuments({
  notes: { $exists: true },
});

log(`WorkoutSession: ${legacyNotes} document(s) with the removed notes field.`);

if (legacyNotes > 0 && apply) {
  await workoutSessions.updateMany(
    { notes: { $exists: true } },
    { $unset: { notes: "" } },
  );
  log("  removed notes.");
}

log(apply ? "\nMigration complete." : "\nDry run complete; nothing was written.");

await mongoose.disconnect();
