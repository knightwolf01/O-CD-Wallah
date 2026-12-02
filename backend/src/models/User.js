import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    plan: { type: String, enum: ['free', 'pro', 'studio'], default: 'free' },
    credits: { type: Number, min: 0, default: 5 },
    processedPayments: { type: [String], default: [], select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.set('toJSON', {
  transform: (_document, result) => {
    result.id = result._id.toString();
    delete result._id;
    delete result.__v;
    delete result.passwordHash;
    delete result.processedPayments;
    return result;
  },
});

export const User = mongoose.model('User', userSchema);

