
// M4 – AI event content writer (organiser only)
// POST /api/ai/event-writer
// Request: { name, category, date, venue, bullets }
// Response: { description, socialPost }

import { Router } from 'express';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { organiserOnly } from '../../m1-auth/middleware/authMiddleware.js';
import { askLLM, extractJson } from '../../../core/llm.js';

const router = Router();

router.post(
  '/event-writer',
  ...organiserOnly,
  asyncHandler(async (req, res) => {
    const {
      name = '',
      category = '',
      date = '',
      venue = '',
      bullets = []
    } = req.body || {};

    const points = (
      Array.isArray(bullets) ? bullets : String(bullets).split('\n')
    )
      .map((b) => String(b).replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    if (points.length < 3 || points.length > 4) {
      throw new AppError(
        400,
        'BULLETS_REQUIRED',
        'Please enter 3 or 4 bullet points (one per line).'
      );
    }

    if (!String(name).trim()) {
      throw new AppError(
        400,
        'NAME_REQUIRED',
        'Enter the event name first.'
      );
    }

    const system = [
      'You write event copy for a college fest web app.',
      'Use ONLY the facts provided. Do not invent prizes, judges, sponsors, times or numbers.',
      'Return a JSON object with exactly two string fields: "description" and "socialPost".',
      'description: 80–120 words, friendly, clear, second person.',
      'socialPost: under 280 characters, 1–3 emojis, 2–3 hashtags.'
    ].join(' ');

    const prompt = `Event: ${name}
Category: ${category}
Date: ${date}
Venue: ${venue}
Key points:
- ${points.join('\n- ')}`;

    const reply = await askLLM({
      system,
      messages: [{ role: 'user', content: prompt }],
      json: true
    });

    const data = extractJson(reply);

    if (!data?.description || !data?.socialPost) {
      throw new AppError(
        502,
        'AI_BAD_FORMAT',
        'The AI reply was not in the expected format. Please try again.'
      );
    }

    res.json({
      description: String(data.description).trim(),
      socialPost: String(data.socialPost).trim()
    });
  })
);

export default router;
