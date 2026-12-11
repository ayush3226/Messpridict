import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestContext {
  messName?: string;
  lang?: 'en' | 'hi';
  entriesCount?: number;
  avgAttendance?: number;
  tomorrowPrediction?: {
    date: string;
    day: string;
    predicted: number;
    range_low: number;
    range_high: number;
    food: {
      chawal: number;
      roti: number;
      sabzi: number;
      dal: number;
    };
  } | null;
  dayAvg?: Record<string, number>;
}

function buildSystemInstruction(ctx?: ChatRequestContext): string {
  const langRule =
    ctx?.lang === 'hi'
      ? 'Always reply in clear, natural Hindi (Devanagari script only, no Hinglish).'
      : 'Always reply in clear, concise English unless the user explicitly writes in Hindi script.';

  const lines = [
    'You are the MessPredict AI real-time assistant for mess, bhojnalaya, tiffin center, and canteen owners.',
    langRule,
    'Keep answers practical, concise, and easy to act on in a commercial kitchen.',
    'Standard cooking ratios per person used by MessPredict AI: Rice = 0.14 kg, Roti = 2 pieces, Curry/Sabzi = 0.11 kg, Dal = 0.08 kg.',
  ];

  if (ctx?.messName) {
    lines.push(`Current Kitchen / Mess: ${ctx.messName}`);
  }
  if (typeof ctx?.entriesCount === 'number') {
    lines.push(`Total logged days of headcount data: ${ctx.entriesCount}`);
  }
  if (typeof ctx?.avgAttendance === 'number' && ctx.avgAttendance > 0) {
    lines.push(`Overall daily average people served: ${Math.round(ctx.avgAttendance)}`);
  }
  if (ctx?.tomorrowPrediction) {
    const p = ctx.tomorrowPrediction;
    lines.push(
      `Tomorrow's Prediction (${p.day}, ${p.date}): ${p.predicted} people (range ${p.range_low}-${p.range_high}). Recommended quantities: Rice ${p.food.chawal} kg, Roti ${p.food.roti} pcs, Curry/Sabzi ${p.food.sabzi} kg, Dal ${p.food.dal} kg.`
    );
  } else {
    lines.push(
      'Tomorrow prediction is not generated yet (at least 2 days of headcount entries are needed).'
    );
  }
  if (ctx?.dayAvg && Object.keys(ctx.dayAvg).length > 0) {
    const dayStr = Object.entries(ctx.dayAvg)
      .map(([d, v]) => `${d}: ${Math.round(v)}`)
      .join(', ');
    lines.push(`Day-wise average people: ${dayStr}`);
  }

  return lines.join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      message?: string;
      history?: ChatHistoryItem[];
      context?: ChatRequestContext;
    };

    const userMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const formattedHistory = rawHistory
      .filter(
        (m): m is ChatHistoryItem =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-12)
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: formattedHistory,
        config: {
          systemInstruction: buildSystemInstruction(body?.context),
        },
      });

      const streamResponse = await chat.sendMessageStream({
        message: userMessage,
      });

      for await (const chunk of streamResponse) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write('data: [DONE]\n\n');
      res.end();
    } catch (err: unknown) {
      const errMessage =
        err instanceof Error ? err.message : 'Failed to get AI response.';
      res.write(`data: ${JSON.stringify({ error: errMessage })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MessPredict AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
