import Replicate from 'replicate';
import { buildPrompt } from '@/lib/styles-data';
import type { RenderProvider, RestyleParams, RenderJob, JobStatus } from './index';

// Flux.1 Kontext Pro — image-editing model that preserves room geometry
const FLUX_KONTEXT_MODEL = 'black-forest-labs/flux-kontext-pro';

function strengthToGuidance(strength: number): number {
  // strength 0.0–1.0 maps to guidance 1.5–5.0
  return 1.5 + strength * 3.5;
}

function strengthToSteps(strength: number): number {
  // subtle changes need fewer steps; dramatic changes need more
  return Math.round(20 + strength * 20);
}

export class ReplicateProvider implements RenderProvider {
  private client: Replicate;

  constructor() {
    this.client = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN!,
    });
  }

  async restyle(params: RestyleParams): Promise<RenderJob> {
    const { inputImageUrl, style, roomType, customPrompt, strength, webhookUrl, renderId } = params;

    const prompt = buildPrompt(style, roomType, customPrompt);

    // webhookUrl may already carry query params (e.g. the shared secret)
    const webhook = new URL(webhookUrl);
    webhook.searchParams.set('renderId', renderId);

    const prediction = await this.client.predictions.create({
      model: FLUX_KONTEXT_MODEL,
      input: {
        prompt,
        input_image: inputImageUrl,
        guidance: strengthToGuidance(strength),
        steps: strengthToSteps(strength),
        output_format: 'jpg',
        output_quality: params.isFreeTier ? 75 : 95,
        safety_tolerance: 2,
        prompt_upsampling: false,
      },
      webhook: webhook.toString(),
      webhook_events_filter: ['completed'],
    });

    return {
      providerJobId: prediction.id,
      status: 'queued',
    };
  }

  async getJobStatus(providerJobId: string): Promise<JobStatus> {
    const prediction = await this.client.predictions.get(providerJobId);

    if (prediction.status === 'succeeded') {
      const rawOutput = prediction.output;
      let outputUrls: string[] = [];

      if (Array.isArray(rawOutput)) {
        outputUrls = rawOutput.filter((u) => typeof u === 'string');
      } else if (typeof rawOutput === 'string') {
        outputUrls = [rawOutput];
      }

      return { status: 'done', outputUrls };
    }

    if (prediction.status === 'failed' || prediction.status === 'canceled') {
      const errMsg = typeof prediction.error === 'string' ? prediction.error : 'Render failed';
      return { status: 'failed', error: errMsg };
    }

    if (prediction.status === 'processing') {
      return { status: 'processing' };
    }

    return { status: 'queued' };
  }
}

export const renderProvider: RenderProvider = new ReplicateProvider();
