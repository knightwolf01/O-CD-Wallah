import OpenAI from 'openai';
import { zodResponseFormat, zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { config } from '../config.js';

const generatedFileSchema = z.object({
  path: z.string().min(1).max(120),
  language: z.enum(['html', 'css', 'javascript', 'json', 'markdown', 'text']),
  content: z.string().min(1).max(200_000),
});

const generatedProjectSchema = z.object({
  title: z.string().min(1).max(80),
  summary: z.string().min(1).max(400),
  files: z.array(generatedFileSchema).min(3).max(8),
  suggestions: z.array(z.string().min(1).max(120)).max(4),
});

let client;

export class GenerationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const getClient = ({ id, apiKey, baseURL }) => {
  if (!client) {
    client = new OpenAI({
      apiKey,
      baseURL,
      timeout: 120_000,
      maxRetries: 0,
      ...(id !== 'openai' && { organization: null, project: null }),
    });
  }
  return client;
};

const sanitizeFiles = (files) => {
  const seen = new Set();
  const cleanFiles = files.map((file) => {
    const path = file.path.replaceAll('\\', '/').replace(/^\.\//, '').trim();
    if (!path || path.startsWith('/') || path.includes('..') || seen.has(path)) {
      throw new GenerationError(502, 'The generated project contained an invalid file path.');
    }
    seen.add(path);
    return { ...file, path };
  });

  if (!cleanFiles.some((file) => file.path.toLowerCase() === 'index.html')) {
    throw new GenerationError(502, 'The generated project did not include index.html.');
  }
  return cleanFiles;
};

const existingProjectContext = (project) => {
  if (!project?.files?.length) return '';
  const files = project.files
    .map((file) => `\n--- ${file.path} ---\n${file.content}`)
    .join('')
    .slice(0, 70_000);
  return `\n\nThe user is refining this existing project. Preserve good work and return the complete updated file set:${files}`;
};

const instructions = `You are the senior product engineer inside O-CD Wallah, an AI website builder.
Create a polished, production-minded static website from the user's request.

Rules:
- Return a complete project that runs by opening index.html.
- Always include index.html, styles.css, and script.js. Include extra local files only when useful.
- Use semantic HTML, responsive CSS, keyboard accessibility, strong visual hierarchy, and realistic copy.
- Use only HTML, CSS, and vanilla JavaScript. Do not require npm, build tools, external APIs, or missing assets.
- Choose typography, spacing, and imagery that fit the subject. Use motion to clarify transitions or emphasize content and respect prefers-reduced-motion.
- Avoid generic hero copy, decorative badges, gratuitous gradients, and repetitive card grids. Use them only when the brief calls for them.
- Never include secrets, analytics IDs, trackers, unsafe eval, or code that exfiltrates data.
- Make the result distinctive and portfolio-ready, not a generic template.
- Suggestions must be concise follow-up improvements the user can request.`;

const jsonInstructions = `Return only a valid JSON object. Put each complete source file in its content string.
Use this shape:
{"title":"Site title","summary":"What the site does","files":[{"path":"index.html","language":"html","content":"<!doctype html>..."},{"path":"styles.css","language":"css","content":"body {...}"},{"path":"script.js","language":"javascript","content":"// Website behavior"}],"suggestions":["Add a contact section"]}
Keep the title at most 80 characters and the summary at most 400 characters. Include 3 to 8 files and up to 4 suggestions of at most 120 characters each. Use html, css, javascript, json, markdown, or text as the language.`;

const generateWithResponses = async (client, model, input) => {
  const response = await client.responses.parse({
    model,
    store: false,
    max_output_tokens: 16_000,
    instructions,
    input,
    text: { format: zodTextFormat(generatedProjectSchema, 'generated_website') },
  });

  if (response.status !== 'completed') {
    throw new GenerationError(502, 'OpenAI did not complete the website. Try a smaller request.');
  }

  return {
    output: response.output_parsed,
    inputTokens: response.usage?.input_tokens || 0,
    outputTokens: response.usage?.output_tokens || 0,
  };
};

const generateWithChat = async (client, provider, input) => {
  const sarvam = provider.id === 'sarvam';
  const systemPrompt = [instructions, jsonInstructions];
  if (sarvam) systemPrompt.push('Keep the complete website compact enough to fit in 4,096 output tokens.');

  const response = await client.chat.completions.create({
    model: provider.model,
    messages: [
      { role: 'system', content: systemPrompt.join('\n\n') },
      { role: 'user', content: input },
    ],
    response_format: provider.id === 'gemini'
      ? zodResponseFormat(generatedProjectSchema, 'generated_website')
      : { type: 'json_object' },
    max_tokens: sarvam ? 4096 : 16_000,
    ...(sarvam && { reasoning_effort: null }),
    ...(provider.id === 'deepseek' && { thinking: { type: 'disabled' } }),
  });

  const choice = response.choices?.[0];
  if (choice?.finish_reason === 'length') {
    throw new GenerationError(502, `${provider.label} reached its output limit. Try a smaller request.`);
  }

  const content = choice?.message?.content?.trim();
  return {
    output: content ? JSON.parse(content) : null,
    inputTokens: response.usage?.prompt_tokens || 0,
    outputTokens: response.usage?.completion_tokens || 0,
  };
};

export const generateProject = async ({ prompt, project }) => {
  const provider = config.ai;
  if (!provider) {
    throw new GenerationError(503, 'AI generation needs a supported provider and API key.');
  }
  if (!provider.apiKey) {
    throw new GenerationError(503, `Set ${provider.envPrefix}_API_KEY to use ${provider.label}.`);
  }

  const input = `${prompt.trim()}${existingProjectContext(project)}`;
  const client = getClient(provider);
  let result;
  try {
    result = provider.id === 'openai'
      ? await generateWithResponses(client, provider.model, input)
      : await generateWithChat(client, provider, input);
  } catch (error) {
    if (error instanceof GenerationError) throw error;
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      throw new GenerationError(502, `${provider.label} returned invalid website data. Try again.`);
    }
    if ([402, 429].includes(error.status)) {
      throw new GenerationError(error.status, `${provider.label} reported a usage limit. Check the provider's credits and quota before retrying.`);
    }
    if ([400, 401, 403, 404].includes(error.status)) {
      throw new GenerationError(502, `${provider.label} rejected the request. Check the API key, model name, and model access.`);
    }
    throw new GenerationError(502, `${provider.label} could not complete the request. Try again shortly.`);
  }

  const parsed = generatedProjectSchema.safeParse(result.output);
  if (!parsed.success) {
    throw new GenerationError(502, `${provider.label} returned incomplete website data. Try again.`);
  }
  return {
    ...parsed.data,
    files: sanitizeFiles(parsed.data.files),
    model: provider.model,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  };
};
