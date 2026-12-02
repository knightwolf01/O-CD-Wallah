import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    path: { type: String, required: true, maxlength: 120 },
    language: { type: String, required: true, maxlength: 30 },
    content: { type: String, required: true, maxlength: 300_000 },
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 10_000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    summary: { type: String, default: '', maxlength: 500 },
    files: { type: [fileSchema], default: [] },
    messages: { type: [messageSchema], default: [] },
    suggestions: { type: [String], default: [] },
    model: { type: String, maxlength: 80 },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
  },
  { timestamps: true },
);

projectSchema.index({ user: 1, updatedAt: -1 });

projectSchema.set('toJSON', {
  transform: (_document, result) => {
    result.id = result._id.toString();
    delete result._id;
    delete result.__v;
    delete result.user;
    return result;
  },
});

export const Project = mongoose.model('Project', projectSchema);

