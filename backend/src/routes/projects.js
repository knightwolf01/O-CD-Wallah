import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Project } from '../models/Project.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (request, response, next) => {
  try {
    const projects = await Project.find({ user: request.user._id })
      .select('title summary files.path updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .limit(100);
    return response.json({ projects: projects.map((project) => project.toJSON()) });
  } catch (error) {
    return next(error);
  }
});

router.get('/:projectId', async (request, response, next) => {
  try {
    const project = await Project.findOne({ _id: request.params.projectId, user: request.user._id });
    if (!project) return response.status(404).json({ error: 'Project not found.' });
    return response.json({ project: project.toJSON() });
  } catch (error) {
    if (error?.name === 'CastError') return response.status(404).json({ error: 'Project not found.' });
    return next(error);
  }
});

const updateSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  files: z.array(z.object({
    path: z.string().trim().min(1).max(120),
    language: z.string().trim().min(1).max(30),
    content: z.string().max(300_000),
  })).min(1).max(30).optional(),
}).refine((value) => value.title || value.files, { message: 'Nothing to update.' });

router.patch('/:projectId', async (request, response, next) => {
  try {
    const result = updateSchema.safeParse(request.body);
    if (!result.success) return response.status(400).json({ error: result.error.issues[0]?.message || 'Invalid update.' });
    const project = await Project.findOneAndUpdate(
      { _id: request.params.projectId, user: request.user._id },
      { $set: result.data },
      { new: true, runValidators: true },
    );
    if (!project) return response.status(404).json({ error: 'Project not found.' });
    return response.json({ project: project.toJSON() });
  } catch (error) {
    if (error?.name === 'CastError') return response.status(404).json({ error: 'Project not found.' });
    return next(error);
  }
});

router.delete('/:projectId', async (request, response, next) => {
  try {
    const project = await Project.findOneAndDelete({ _id: request.params.projectId, user: request.user._id });
    if (!project) return response.status(404).json({ error: 'Project not found.' });
    return response.json({ ok: true });
  } catch (error) {
    if (error?.name === 'CastError') return response.status(404).json({ error: 'Project not found.' });
    return next(error);
  }
});

export default router;

