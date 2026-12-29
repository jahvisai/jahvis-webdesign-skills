#!/usr/bin/env node
/**
 * Nano Banana Pro (Gemini 3 Pro Image) generator. Portable.
 * Usage:  node scripts/gen-image.mjs "<prompt>" <out.jpg> [aspectRatio]
 * aspect: 16:9 | 4:3 | 3:2 | 1:1 | 9:16  (default 4:3)
 * Needs GEMINI_API_KEY in env .
 * Writes the image (returned as JPEG) to <out>. Prints {ok,model,out,bytes}.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [prompt, out, aspect = '4:3'] = process.argv.slice(2);
if (!prompt || !out) {
  console.error('Usage: node scripts/gen-image.mjs "<prompt>" <out.jpg> [aspectRatio]');
  process.exit(1);
}
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('GEMINI_API_KEY not set'); process.exit(1); }

const MODELS = ['gemini-3-pro-image-preview', 'gemini-2.5-flash-image'];

async function gen(model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${KEY}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } },
  };
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${model} HTTP ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const img = parts.find((p) => p.inlineData?.data);
  if (!img) throw new Error(`${model}: no image in response`);
  return Buffer.from(img.inlineData.data, 'base64');
}

let lastErr;
for (const model of MODELS) {
  try {
    const buf = await gen(model);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, buf);
    console.log(JSON.stringify({ ok: true, model, out, bytes: buf.length }));
    process.exit(0);
  } catch (e) { lastErr = e; console.error(`[fallback] ${e.message}`); }
}
console.error(`FAILED: ${lastErr?.message}`);
process.exit(1);
