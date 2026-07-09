export interface RestyleParams {
  inputImageUrl: string;
  style: string;
  roomType: string;
  customPrompt?: string;
  strength: number;
  numVariations: number;
  webhookUrl: string;
  renderId: string;
  isFreeTier: boolean;
}

export interface RenderJob {
  providerJobId: string;
  status: 'queued' | 'processing';
}

export interface JobStatus {
  status: 'queued' | 'processing' | 'done' | 'failed';
  outputUrls?: string[];
  error?: string;
}

export interface RenderProvider {
  restyle(params: RestyleParams): Promise<RenderJob>;
  getJobStatus(providerJobId: string): Promise<JobStatus>;
}
