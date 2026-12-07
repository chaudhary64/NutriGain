import mongoose from "mongoose";

const WeightEntrySchema = new mongoose.Schema({
  weight: {
    type: Number,
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, "Please provide an email"],
    unique: true,
    lowercase: true,
    trim: true,
  },
  // Never selected by default; the two routes that verify a password ask for
  // it explicitly with .select("+password").
  password: {
    type: String,
    required: [true, "Please provide a password"],
    select: false,
  },
  name: {
    type: String,
    required: [true, "Please provide a name"],
  },
  isAdmin: {
    type: Boolean,
    default: false,
  },
  weightEntries: [WeightEntrySchema],
  // Only set once the reader picks one (onboarding, the profile form, or the
  // progress chart). No default: an unset target stays unset instead of
  // materialising as a weight nobody chose.
  targetWeight: {
    type: Number,
  },
  theme: {
    type: String,
    enum: ["light", "dark", ""],
    default: "", // empty = follow OS on first visit
  },
  macroGoals: {
    calories: { type: Number, default: 1900 },
    protein: { type: Number, default: 120 },
    carbs: { type: Number, default: 170 },
    fats: { type: Number, default: 60 },
  },
  // Onboarding profile (optional — only set once the wizard is completed).
  profile: {
    sex: { type: String, enum: ["male", "female", "other", ""], default: "" },
    age: { type: Number, min: 13, max: 100 },
    heightCm: { type: Number, min: 100, max: 250 },
    activityLevel: {
      type: String,
      enum: ["sedentary", "light", "moderate", "active", "athlete", ""],
      default: "",
    },
    goal: { type: String, enum: ["cut", "maintain", "bulk", ""], default: "" },
  },
  // Bumped on password change. Embedded in the session JWT and checked in
  // withAuth, so changing the password instantly invalidates sessions that
  // were signed before the change (other devices).
  tokenVersion: {
    type: Number,
    default: 0,
  },
  // Set once onboarding (or its skip) completes. Null = not onboarded —
  // the dashboard layout gates on this; profile-editable via /api/onboarding.
  onboardedAt: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Force complete model recompilation in development to ensure schema changes are recognized
if (process.env.NODE_ENV !== "production" && mongoose.models.User) {
  delete mongoose.models.User;
  delete mongoose.connection.models.User;
}

export default mongoose.models.User || mongoose.model("User", UserSchema);
