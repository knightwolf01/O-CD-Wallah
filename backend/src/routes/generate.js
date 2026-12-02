import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { GenerationError, generateProject } from '../services/generation.js';

const router = Router();

const requestSchema = z.object({
  prompt: z.string().trim().min(10).max(4_000),
  projectId: z.string().trim().min(1).optional(),
});

router.post('/', requireAuth, async (request, response, next) => {
  let creditReserved = false;
  try {
    const result = requestSchema.safeParse(request.body);
    if (!result.success) {
      return response.status(400).json({ error: 'Describe the website in at least 10 characters.' });
    }

    let project = null;
    if (result.data.projectId) {
      project = await Project.findOne({ _id: result.data.projectId, user: request.user._id });
      if (!project) return response.status(404).json({ error: 'Project not found.' });
    }

    const reservedUser = await User.findOneAndUpdate(
      { _id: request.user._id, credits: { $gt: 0 } },
      { $inc: { credits: -1 } },
      { new: true },
    );
    if (!reservedUser) return response.status(402).json({ error: 'You are out of credits. Choose a pack to continue.' });
    creditReserved = true;

    const generated = await generateProject({ prompt: result.data.prompt, project });
    const messages = [
      { role: 'user', content: result.data.prompt },
      { role: 'assistant', content: generated.summary },
    ];

    if (project) {
      project.title = generated.title;
      project.summary = generated.summary;
      project.files = generated.files;
      project.suggestions = generated.suggestions;
      project.model = generated.model;
      project.inputTokens += generated.inputTokens;
      project.outputTokens += generated.outputTokens;
      project.messages = [...project.messages, ...messages].slice(-20);
      await project.save();
    } else {
      project = await Project.create({
        user: request.user._id,
        ...generated,
        messages,
      });
    }

    return response.status(result.data.projectId ? 200 : 201).json({
      project: project.toJSON(),
      user: reservedUser.toJSON(),
    });
  } catch (error) {
    if (creditReserved) {
      await User.updateOne({ _id: request.user._id }, { $inc: { credits: 1 } }).catch(() => undefined);
    }
    if (error instanceof GenerationError) {
      return response.status(error.status).json({ error: error.message });
    }
    return next(error);
  }
});

export default router;

