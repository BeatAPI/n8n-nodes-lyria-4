import crypto from 'node:crypto';
import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from 'n8n-workflow';

const DEFAULT_MODEL = 'lyria-4';

export class BeatApiLyria4 implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'BeatAPI Lyria 4',
    name: 'beatApiLyria4',
    icon: 'file:beatapi.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'Generate 48 kHz stereo songs (M4A + WAV + cover art + lyrics), cover/translate, extend, replace sections, upload instrumentals, or write lyrics via BeatAPI Lyria 4 API.',
    defaults: { name: 'BeatAPI Lyria 4' },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [{ name: 'beatApiApi', required: true }],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Generate Song ($0.08)', value: 'generate', action: 'Generate a full song with Lyria 4' },
          { name: 'Extend Song ($0.08)', value: 'extend', action: 'Extend an existing Lyria song or uploaded instrumental' },
          { name: 'Replace Section ($0.08)', value: 'replace_section', action: 'Rewrite a time window of a Lyria song' },
          { name: 'Cover / Translate ($0.08 · Lyria 4)', value: 'cover', action: 'Remake a Lyria 4 song in a new style or language' },
          { name: 'Upload Instrumental ($0.01 · Lyria 4)', value: 'upload', action: 'Register a public HTTPS instrumental audio file' },
          { name: 'Generate Lyrics ($0.02)', value: 'lyrics', action: 'Generate structured lyrics and style prompt' },
          { name: 'Get Task Result', value: 'getTask', action: 'Get BeatAPI task result' },
        ],
        default: 'generate',
      },
      {
        displayName: 'Model ID',
        name: 'model',
        type: 'options',
        options: [
          { name: 'lyria-4 (Latest · all 6 actions)', value: 'lyria-4' },
          { name: 'lyria-3.5 (Supports target duration on generate)', value: 'lyria-3.5' },
          { name: 'lyria-3-pro (Previous gen · supports target duration)', value: 'lyria-3-pro' },
        ],
        default: DEFAULT_MODEL,
        displayOptions: { show: { operation: ['generate', 'extend', 'replace_section', 'lyrics'] } },
      },
      {
        displayName: 'Prompt',
        name: 'prompt',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        displayOptions: { show: { operation: ['generate', 'extend', 'replace_section', 'cover', 'lyrics'] } },
        description: 'Song style/genre description or instruction (<=5,000 chars; <=3,000 chars for lyrics).',
      },
      {
        displayName: 'Lyrics (Optional)',
        name: 'lyrics',
        type: 'string',
        typeOptions: { rows: 6 },
        default: '',
        displayOptions: { show: { operation: ['generate'] } },
        description: 'Optional lyrics with section tags like [Verse] and [Chorus] (<=5,000 chars).',
      },
      {
        displayName: 'Title (Optional)',
        name: 'title',
        type: 'string',
        default: '',
        displayOptions: { show: { operation: ['generate', 'extend', 'replace_section', 'cover'] } },
        description: 'Optional song title (<=80 characters).',
      },
      {
        displayName: 'BPM (Optional, 0 = Auto)',
        name: 'bpm',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 300 },
        default: 0,
        displayOptions: { show: { operation: ['generate'] } },
        description: 'Optional tempo in BPM (1–300; leave 0 to omit).',
      },
      {
        displayName: 'Seed (Optional, -1 = Auto)',
        name: 'seed',
        type: 'number',
        typeOptions: { minValue: -1, maxValue: 2147483647 },
        default: -1,
        displayOptions: { show: { operation: ['generate', 'extend', 'replace_section', 'cover'] } },
        description: 'Optional integer seed (0–2147483647; leave -1 to omit).',
      },
      {
        displayName: 'Target Duration (lyria-3.5 / lyria-3-pro Only, 0 = Omit)',
        name: 'generateDuration',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 240 },
        default: 0,
        displayOptions: { show: { operation: ['generate'], model: ['lyria-3.5', 'lyria-3-pro'] } },
        description: 'Target length in seconds (1–240). Never sent on lyria-4 generate.',
      },
      {
        displayName: 'Source Task ID',
        name: 'sourceTaskId',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { operation: ['extend', 'replace_section', 'cover'] } },
        description: 'Succeeded BeatAPI Lyria task ID (song or upload) to work on.',
      },
      {
        displayName: 'Audio ID (Optional)',
        name: 'audioId',
        type: 'string',
        default: '',
        displayOptions: { show: { operation: ['extend', 'replace_section', 'cover'] } },
        description: 'Optional output.tracks[0].id from the source task.',
      },
      {
        displayName: 'Continue At (Seconds)',
        name: 'continueAt',
        type: 'number',
        typeOptions: { minValue: 0 },
        default: 60,
        required: true,
        displayOptions: { show: { operation: ['extend'] } },
      },
      {
        displayName: 'Extend Duration Seconds (Optional, 0 = Auto, Max 164)',
        name: 'extendDuration',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 164 },
        default: 0,
        displayOptions: { show: { operation: ['extend'] } },
      },
      {
        displayName: 'Section Start (Seconds)',
        name: 'sectionStart',
        type: 'number',
        typeOptions: { minValue: 0 },
        default: 10,
        required: true,
        displayOptions: { show: { operation: ['replace_section'] } },
      },
      {
        displayName: 'Section End (Seconds)',
        name: 'sectionEnd',
        type: 'number',
        typeOptions: { minValue: 1 },
        default: 20,
        required: true,
        displayOptions: { show: { operation: ['replace_section'] } },
      },
      {
        displayName: 'Cover Strength (0–1)',
        name: 'strength',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 1, numberPrecision: 2 },
        default: 0.5,
        displayOptions: { show: { operation: ['cover'] } },
      },
      {
        displayName: 'Instrumental Audio URL (Public HTTPS)',
        name: 'audioUrl',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { operation: ['upload'] } },
        description: 'Public HTTPS link to an instrumental-only audio file (no vocals yet).',
      },
      {
        displayName: 'Callback URL (Optional)',
        name: 'callbackUrl',
        type: 'string',
        default: '',
        displayOptions: { show: { operation: ['generate', 'extend', 'replace_section', 'cover', 'upload', 'lyrics'] } },
      },
      {
        displayName: 'Task ID',
        name: 'taskId',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { operation: ['getTask'] } },
      },
      {
        displayName: 'Wait Until Completed',
        name: 'waitUntilDone',
        type: 'boolean',
        default: true,
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];
    const creds = await this.getCredentials('beatApiApi');
    const baseUrl = String(creds.baseUrl || 'https://api.beatapi.io').replace(/\/+$/, '');

    for (let i = 0; i < items.length; i++) {
      const op = this.getNodeParameter('operation', i) as string;
      const wait = this.getNodeParameter('waitUntilDone', i) as boolean;

      let taskId: string;
      let latest: IDataObject;

      if (op === 'getTask') {
        taskId = (this.getNodeParameter('taskId', i) as string).trim();
        const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'beatApiApi', {
          method: 'GET',
          url: `${baseUrl}/v1/tasks/${encodeURIComponent(taskId)}`,
          json: true,
        })) as IDataObject;
        latest = (res.data as IDataObject) ?? res;
      } else {
        const callbackUrl = (this.getNodeParameter('callbackUrl', i, '') as string).trim();
        const body: IDataObject = {};

        if (op === 'generate') {
          const model = (this.getNodeParameter('model', i, DEFAULT_MODEL) as string).trim() || DEFAULT_MODEL;
          const prompt = (this.getNodeParameter('prompt', i, '') as string).trim();
          const lyrics = (this.getNodeParameter('lyrics', i, '') as string).trim();
          const title = (this.getNodeParameter('title', i, '') as string).trim();
          const bpm = this.getNodeParameter('bpm', i, 0) as number;
          const seed = this.getNodeParameter('seed', i, -1) as number;
          if (!prompt && !lyrics) {
            throw new Error('generate requires "prompt", "lyrics", or both.');
          }
          body.model = model;
          body.action = 'generate';
          if (prompt) body.prompt = prompt;
          if (lyrics) body.lyrics = lyrics;
          if (title) body.title = title;
          if (bpm >= 1 && bpm <= 300) body.bpm = Math.trunc(bpm);
          if (seed >= 0) body.seed = Math.trunc(seed);
          if (model !== 'lyria-4') {
            const genDur = this.getNodeParameter('generateDuration', i, 0) as number;
            if (genDur >= 1 && genDur <= 240) body.duration = genDur;
          }
        } else if (op === 'extend') {
          const model = (this.getNodeParameter('model', i, DEFAULT_MODEL) as string).trim() || DEFAULT_MODEL;
          const sourceTaskId = (this.getNodeParameter('sourceTaskId', i) as string).trim();
          const audioId = (this.getNodeParameter('audioId', i, '') as string).trim();
          const prompt = (this.getNodeParameter('prompt', i, '') as string).trim();
          const continueAt = this.getNodeParameter('continueAt', i, 0) as number;
          const extendDuration = this.getNodeParameter('extendDuration', i, 0) as number;
          const title = (this.getNodeParameter('title', i, '') as string).trim();
          const seed = this.getNodeParameter('seed', i, -1) as number;
          if (!prompt) throw new Error('extend requires "prompt".');
          if (extendDuration > 164) throw new Error('extend "duration" cannot exceed 164 seconds.');
          body.model = model;
          body.action = 'extend';
          body.source_task_id = sourceTaskId;
          body.prompt = prompt;
          body.continue_at = continueAt;
          if (audioId) body.audio_id = audioId;
          if (extendDuration > 0) body.duration = extendDuration;
          if (title) body.title = title;
          if (seed >= 0) body.seed = Math.trunc(seed);
        } else if (op === 'replace_section') {
          const model = (this.getNodeParameter('model', i, DEFAULT_MODEL) as string).trim() || DEFAULT_MODEL;
          const sourceTaskId = (this.getNodeParameter('sourceTaskId', i) as string).trim();
          const audioId = (this.getNodeParameter('audioId', i, '') as string).trim();
          const prompt = (this.getNodeParameter('prompt', i, '') as string).trim();
          const sectionStart = this.getNodeParameter('sectionStart', i, 0) as number;
          const sectionEnd = this.getNodeParameter('sectionEnd', i, 0) as number;
          const title = (this.getNodeParameter('title', i, '') as string).trim();
          const seed = this.getNodeParameter('seed', i, -1) as number;
          if (!prompt) throw new Error('replace_section requires "prompt".');
          if (sectionEnd <= sectionStart) throw new Error('"section_end" must be after "section_start".');
          body.model = model;
          body.action = 'replace_section';
          body.source_task_id = sourceTaskId;
          body.section_start = sectionStart;
          body.section_end = sectionEnd;
          body.prompt = prompt;
          if (audioId) body.audio_id = audioId;
          if (title) body.title = title;
          if (seed >= 0) body.seed = Math.trunc(seed);
        } else if (op === 'cover') {
          const sourceTaskId = (this.getNodeParameter('sourceTaskId', i) as string).trim();
          const audioId = (this.getNodeParameter('audioId', i, '') as string).trim();
          const prompt = (this.getNodeParameter('prompt', i, '') as string).trim();
          const strength = this.getNodeParameter('strength', i, 0.5) as number;
          const title = (this.getNodeParameter('title', i, '') as string).trim();
          const seed = this.getNodeParameter('seed', i, -1) as number;
          if (!prompt) throw new Error('cover requires "prompt".');
          body.model = DEFAULT_MODEL;
          body.action = 'cover';
          body.source_task_id = sourceTaskId;
          body.prompt = prompt;
          body.strength = strength;
          if (audioId) body.audio_id = audioId;
          if (title) body.title = title;
          if (seed >= 0) body.seed = Math.trunc(seed);
        } else if (op === 'upload') {
          const audioUrl = (this.getNodeParameter('audioUrl', i) as string).trim();
          if (!audioUrl.startsWith('https://')) {
            throw new Error('upload requires a public https:// instrumental audio URL.');
          }
          body.model = DEFAULT_MODEL;
          body.action = 'upload';
          body.audio_url = audioUrl;
        } else if (op === 'lyrics') {
          const model = (this.getNodeParameter('model', i, DEFAULT_MODEL) as string).trim() || DEFAULT_MODEL;
          const prompt = (this.getNodeParameter('prompt', i, '') as string).trim();
          if (!prompt || prompt.length > 3000) {
            throw new Error('lyrics requires "prompt" (1–3,000 characters).');
          }
          body.model = model;
          body.action = 'lyrics';
          body.prompt = prompt;
        }

        if (callbackUrl) body.callback_url = callbackUrl;

        const created = (await this.helpers.httpRequestWithAuthentication.call(this, 'beatApiApi', {
          method: 'POST',
          url: `${baseUrl}/v1/audios/tasks`,
          headers: { 'Idempotency-Key': crypto.randomUUID() },
          body,
          json: true,
        })) as IDataObject;
        latest = (created.data as IDataObject) ?? created;
        taskId = String(latest.id);
      }

      if (wait) {
        const deadline = Date.now() + 600_000;
        while (
          latest.status !== 'succeeded' &&
          latest.status !== 'failed' &&
          latest.status !== 'canceled' &&
          Date.now() < deadline
        ) {
          const waitSec = Math.max(3, Math.min(15, Number(latest.poll_after_seconds) || 5));
          await new Promise((r) => setTimeout(r, waitSec * 1000));
          const polled = (await this.helpers.httpRequestWithAuthentication.call(this, 'beatApiApi', {
            method: 'GET',
            url: `${baseUrl}/v1/tasks/${encodeURIComponent(taskId)}`,
            json: true,
          })) as IDataObject;
          latest = (polled.data as IDataObject) ?? polled;
        }
      }

      out.push({ json: latest, pairedItem: { item: i } });
    }

    return [out];
  }
}
