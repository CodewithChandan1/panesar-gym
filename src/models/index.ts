import mongoose, { Schema, type Document, type Model } from "mongoose";

export type UserRole = "owner" | "member";

export interface IWeightEntry {
  weightKg: number;
  recordedAt: Date;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  age?: number;
  weightKg?: number;
  goalWeightKg?: number;
  weightHistory: IWeightEntry[];
  whatsappNumber: string;
  googleId?: string;
  avatarUrl?: string;
  profileCompleted: boolean;
  qrToken: string;
  createdAt: Date;
  updatedAt: Date;
}

const WeightEntrySchema = new Schema<IWeightEntry>(
  {
    weightKg: { type: Number, required: true },
    recordedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    role: { type: String, enum: ["owner", "member"], default: "member", required: true },
    age: { type: Number, min: 12, max: 100 },
    weightKg: { type: Number, min: 25, max: 300 },
    goalWeightKg: { type: Number, min: 25, max: 300 },
    weightHistory: { type: [WeightEntrySchema], default: [] },
    whatsappNumber: { type: String, default: "", trim: true },
    googleId: { type: String, sparse: true },
    avatarUrl: { type: String },
    profileCompleted: { type: Boolean, default: false },
    qrToken: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export interface IPlan extends Document {
  name: string;
  slug: "monthly" | "quarterly" | "yearly";
  durationDays: number;
  priceInr: number;
  description: string;
  features: string[];
  isPopular: boolean;
  isActive: boolean;
  createdAt: Date;
}

const PlanSchema = new Schema<IPlan>(
  {
    name: { type: String, required: true },
    slug: {
      type: String,
      enum: ["monthly", "quarterly", "yearly"],
      required: true,
      unique: true,
    },
    durationDays: { type: Number, required: true },
    priceInr: { type: Number, required: true },
    description: { type: String, required: true },
    features: [{ type: String }],
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export interface IMembership extends Document {
  userId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  planName: string;
  planSlug: string;
  startDate: Date;
  expiryDate: Date;
  status: "active" | "expired" | "pending";
  feeStatus: "paid" | "pending" | "overdue";
  amountDue: number;
  createdAt: Date;
  updatedAt: Date;
}

const MembershipSchema = new Schema<IMembership>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "Plan", required: true },
    planName: { type: String, required: true },
    planSlug: { type: String, required: true },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ["active", "expired", "pending"],
      default: "active",
    },
    feeStatus: {
      type: String,
      enum: ["paid", "pending", "overdue"],
      default: "paid",
    },
    amountDue: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export interface IPayment extends Document {
  userId: mongoose.Types.ObjectId;
  membershipId?: mongoose.Types.ObjectId;
  planId?: mongoose.Types.ObjectId;
  planName: string;
  amountInr: number;
  method: "online" | "cash" | "upi" | "card";
  status: "paid" | "pending" | "rejected";
  utrNumber?: string;
  notes?: string;
  recordedBy: string;
  verifiedBy?: string;
  verifiedAt?: Date;
  paidAt: Date;
  createdAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    membershipId: { type: Schema.Types.ObjectId, ref: "Membership" },
    planId: { type: Schema.Types.ObjectId, ref: "Plan" },
    planName: { type: String, required: true },
    amountInr: { type: Number, required: true },
    method: {
      type: String,
      enum: ["online", "cash", "upi", "card"],
      default: "upi",
    },
    status: { type: String, enum: ["paid", "pending", "rejected"], default: "paid" },
    utrNumber: { type: String },
    notes: { type: String },
    recordedBy: { type: String, default: "system" },
    verifiedBy: { type: String },
    verifiedAt: { type: Date },
    paidAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export interface IAttendance extends Document {
  userId: mongoose.Types.ObjectId;
  dateKey: string;
  punchIn: Date;
  punchOut?: Date | null;
  durationMinutes: number;
  source: "QR" | "Manual";
  manualNote?: string;
  recordedByAdmin?: string;
  autoClosedAt10PM?: boolean;
  batch: "morning" | "evening";
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    punchIn: { type: Date, required: true, default: Date.now },
    punchOut: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0 },
    source: { type: String, enum: ["QR", "Manual"], default: "QR" },
    manualNote: { type: String },
    recordedByAdmin: { type: String },
    autoClosedAt10PM: { type: Boolean, default: false },
    batch: { type: String, enum: ["morning", "evening"], default: "evening" },
  },
  { timestamps: true }
);
AttendanceSchema.index({ userId: 1, punchIn: -1 });

export interface IExercise extends Document {
  code: string;
  name: string;
  bodyPart: string;
  target: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  instructions: string[];
  tips?: string;
  mediaUrl?: string;
}

const ExerciseSchema = new Schema<IExercise>(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, index: true },
    bodyPart: { type: String, required: true, index: true },
    target: { type: String, required: true, index: true },
    secondaryMuscles: [{ type: String }],
    equipment: { type: String, required: true, index: true },
    category: { type: String, required: true },
    instructions: [{ type: String }],
    tips: { type: String },
    mediaUrl: { type: String },
  },
  { timestamps: true }
);

export interface IWorkoutExerciseItem {
  exerciseCode: string;
  name: string;
  bodyPart: string;
  target: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  instructions: string[];
  mediaUrl?: string;
  sets: number;
  warmupSets?: number;
  reps: string;
  restSeconds: number;
  supersetGroup?: string;
  notes?: string;
}

export interface IWorkoutDay {
  weekday?: string;
  dayName: string;
  focus: string;
  isRestDay?: boolean;
  exercises: IWorkoutExerciseItem[];
}

export interface IWorkoutPlan extends Document {
  memberId: mongoose.Types.ObjectId;
  title: string;
  goal: string;
  starterTemplate?: string;
  assignedBy: string;
  days: IWorkoutDay[];
  updatedAt: Date;
  createdAt: Date;
}

const WorkoutExerciseItemSchema = new Schema<IWorkoutExerciseItem>(
  {
    exerciseCode: { type: String, required: true },
    name: { type: String, required: true },
    bodyPart: { type: String, required: true },
    target: { type: String, required: true },
    secondaryMuscles: [{ type: String }],
    equipment: { type: String, required: true },
    category: { type: String, required: true },
    instructions: [{ type: String }],
    mediaUrl: { type: String, default: "" },
    sets: { type: Number, required: true, default: 3 },
    warmupSets: { type: Number, default: 0 },
    reps: { type: String, required: true, default: "10-12" },
    restSeconds: { type: Number, default: 75 },
    supersetGroup: { type: String, default: "" },
    notes: { type: String },
  },
  { _id: false }
);

const WorkoutDaySchema = new Schema<IWorkoutDay>(
  {
    weekday: { type: String },
    dayName: { type: String, required: true },
    focus: { type: String, required: true },
    isRestDay: { type: Boolean, default: false },
    exercises: [WorkoutExerciseItemSchema],
  },
  { _id: false }
);

const WorkoutPlanSchema = new Schema<IWorkoutPlan>(
  {
    memberId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    goal: { type: String, required: true },
    starterTemplate: { type: String },
    assignedBy: { type: String, default: "Avtar Singh" },
    days: [WorkoutDaySchema],
  },
  { timestamps: true }
);

export interface IWorkoutLoggedSet {
  weightKg: number;
  reps: number;
  isWarmup?: boolean;
  isPR?: boolean;
  estimated1RM?: number;
}

export interface IWorkoutLogEntry {
  exerciseCode: string;
  exerciseName: string;
  bodyPart: string;
  target: string;
  equipment: string;
  sets: IWorkoutLoggedSet[];
}

export interface IWorkoutLog extends Document {
  memberId: mongoose.Types.ObjectId;
  dateKey: string;
  workoutTitle: string;
  dayName: string;
  durationMinutes: number;
  totalVolumeKg: number;
  prsHit: number;
  entries: IWorkoutLogEntry[];
  completedAt: Date;
  createdAt: Date;
}

const WorkoutLoggedSetSchema = new Schema<IWorkoutLoggedSet>(
  {
    weightKg: { type: Number, required: true, min: 0 },
    reps: { type: Number, required: true, min: 0 },
    isWarmup: { type: Boolean, default: false },
    isPR: { type: Boolean, default: false },
    estimated1RM: { type: Number, default: 0 },
  },
  { _id: false }
);

const WorkoutLogEntrySchema = new Schema<IWorkoutLogEntry>(
  {
    exerciseCode: { type: String, required: true },
    exerciseName: { type: String, required: true },
    bodyPart: { type: String, required: true },
    target: { type: String, required: true },
    equipment: { type: String, required: true },
    sets: [WorkoutLoggedSetSchema],
  },
  { _id: false }
);

const WorkoutLogSchema = new Schema<IWorkoutLog>(
  {
    memberId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    dateKey: { type: String, required: true, index: true },
    workoutTitle: { type: String, required: true },
    dayName: { type: String, required: true },
    durationMinutes: { type: Number, default: 45 },
    totalVolumeKg: { type: Number, default: 0 },
    prsHit: { type: Number, default: 0 },
    entries: [WorkoutLogEntrySchema],
    completedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export interface IDietMeal {
  time: string;
  name: string;
  items: string[];
  notes?: string;
}

export interface IDietPdfFile {
  filename: string;
  contentType: string;
  sizeBytes: number;
  data: Buffer;
  uploadedAt: Date;
}

export interface IDietPlan extends Document {
  memberId: mongoose.Types.ObjectId;
  title: string;
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
  waterLiters: number;
  meals: IDietMeal[];
  notes?: string;
  pdfFile?: IDietPdfFile;
  assignedBy: string;
  updatedAt: Date;
  createdAt: Date;
}

const DietMealSchema = new Schema<IDietMeal>(
  {
    time: { type: String, required: true },
    name: { type: String, required: true },
    items: [{ type: String }],
    notes: { type: String },
  },
  { _id: false }
);

const DietPlanSchema = new Schema<IDietPlan>(
  {
    memberId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, default: "Personalized Diet Chart" },
    dailyCalories: { type: Number, default: 0 },
    proteinGrams: { type: Number, default: 0 },
    carbsGrams: { type: Number, default: 0 },
    fatsGrams: { type: Number, default: 0 },
    waterLiters: { type: Number, default: 3.5 },
    meals: [DietMealSchema],
    notes: { type: String },
    pdfFile: {
      filename: { type: String },
      contentType: { type: String },
      sizeBytes: { type: Number },
      data: { type: Buffer },
      uploadedAt: { type: Date },
    },
    assignedBy: { type: String, default: "Avtar Singh" },
  },
  { timestamps: true }
);

export interface IEnquiry extends Document {
  name: string;
  phone: string;
  goal: string;
  message: string;
  status: "new" | "called" | "joined";
  createdAt: Date;
}

const EnquirySchema = new Schema<IEnquiry>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    goal: { type: String, required: true },
    message: { type: String, default: "" },
    status: { type: String, enum: ["new", "called", "joined"], default: "new" },
  },
  { timestamps: true }
);

export interface ITrialBooking extends Document {
  name: string;
  whatsappNumber: string;
  preferredDate: string;
  preferredBatch: "morning" | "evening";
  goal: string;
  status: "booked" | "came" | "joined" | "no-show";
  bookedByUserId?: mongoose.Types.ObjectId;
  confirmationSent: boolean;
  morningReminderSent: boolean;
  createdAt: Date;
}

const TrialBookingSchema = new Schema<ITrialBooking>(
  {
    name: { type: String, required: true, trim: true },
    whatsappNumber: { type: String, required: true, trim: true },
    preferredDate: { type: String, required: true },
    preferredBatch: { type: String, enum: ["morning", "evening"], required: true },
    goal: { type: String, required: true },
    status: {
      type: String,
      enum: ["booked", "came", "joined", "no-show"],
      default: "booked",
    },
    bookedByUserId: { type: Schema.Types.ObjectId, ref: "User" },
    confirmationSent: { type: Boolean, default: false },
    morningReminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export type WhatsAppTriggerType =
  | "renewal_7d"
  | "renewal_2d"
  | "renewal_0d"
  | "missing_7d"
  | "fees_pending"
  | "enquiry_auto"
  | "trial_confirm"
  | "trial_morning";

export interface IWhatsAppFollowupLog extends Document {
  recipientName: string;
  whatsappNumber: string;
  memberId?: mongoose.Types.ObjectId;
  triggerType: WhatsAppTriggerType;
  templateName: string;
  messagePreview: string;
  channel: "cloud_api" | "layer1_fallback";
  deliveryStatus: "sent" | "delivered" | "read" | "failed" | "skipped_unconfigured";
  providerMessageId?: string;
  errorMessage?: string;
  sentAt: Date;
}

const WhatsAppFollowupLogSchema = new Schema<IWhatsAppFollowupLog>(
  {
    recipientName: { type: String, required: true },
    whatsappNumber: { type: String, required: true },
    memberId: { type: Schema.Types.ObjectId, ref: "User" },
    triggerType: {
      type: String,
      enum: [
        "renewal_7d",
        "renewal_2d",
        "renewal_0d",
        "missing_7d",
        "fees_pending",
        "enquiry_auto",
        "trial_confirm",
        "trial_morning",
      ],
      required: true,
    },
    templateName: { type: String, required: true },
    messagePreview: { type: String, required: true },
    channel: {
      type: String,
      enum: ["cloud_api", "layer1_fallback"],
      default: "layer1_fallback",
    },
    deliveryStatus: {
      type: String,
      enum: ["sent", "delivered", "read", "failed", "skipped_unconfigured"],
      default: "skipped_unconfigured",
    },
    providerMessageId: { type: String },
    errorMessage: { type: String },
    sentAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export interface IWhatsAppTemplateConfig extends Document {
  triggerType: WhatsAppTriggerType;
  label: string;
  metaTemplateName: string;
  languageCode: string;
  enabled: boolean;
  body: string;
}

const WhatsAppTemplateConfigSchema = new Schema<IWhatsAppTemplateConfig>(
  {
    triggerType: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    metaTemplateName: { type: String, required: true },
    languageCode: { type: String, default: "en" },
    enabled: { type: Boolean, default: true },
    body: { type: String, required: true },
  },
  { timestamps: true }
);

export interface ISetting extends Document {
  key: string;
  token?: string;
  generatedAt: Date;
  updatedBy: string;
  upiId?: string;
  payeeName?: string;
  accentColor?: string;
  qrImage?: {
    filename: string;
    contentType: string;
    sizeBytes: number;
    data: Buffer;
  };
}

const SettingSchema = new Schema<ISetting>(
  {
    key: { type: String, required: true, unique: true },
    token: { type: String, default: "" },
    generatedAt: { type: Date, required: true, default: Date.now },
    updatedBy: { type: String, default: "system" },
    upiId: { type: String, default: "" },
    payeeName: { type: String, default: "Panesar Gym" },
    accentColor: { type: String },
    qrImage: {
      filename: { type: String },
      contentType: { type: String },
      sizeBytes: { type: Number },
      data: { type: Buffer },
    },
  },
  { timestamps: true }
);

function getModel<T extends Document>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const User = getModel<IUser>("User", UserSchema);
export const Plan = getModel<IPlan>("Plan", PlanSchema);
export const Membership = getModel<IMembership>("Membership", MembershipSchema);
export const Payment = getModel<IPayment>("Payment", PaymentSchema);
export const Attendance = getModel<IAttendance>("Attendance", AttendanceSchema);
export const Exercise = getModel<IExercise>("Exercise", ExerciseSchema);
export const WorkoutPlan = getModel<IWorkoutPlan>("WorkoutPlan", WorkoutPlanSchema);
export const WorkoutLog = getModel<IWorkoutLog>("WorkoutLog", WorkoutLogSchema);
export const DietPlan = getModel<IDietPlan>("DietPlan", DietPlanSchema);
export const Enquiry = getModel<IEnquiry>("Enquiry", EnquirySchema);
export const TrialBooking = getModel<ITrialBooking>("TrialBooking", TrialBookingSchema);
export const WhatsAppFollowupLog = getModel<IWhatsAppFollowupLog>(
  "WhatsAppFollowupLog",
  WhatsAppFollowupLogSchema
);
export const WhatsAppTemplateConfig = getModel<IWhatsAppTemplateConfig>(
  "WhatsAppTemplateConfig",
  WhatsAppTemplateConfigSchema
);
export const Setting = getModel<ISetting>("Setting", SettingSchema);
