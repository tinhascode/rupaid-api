import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../config/env.schema.js';

export class EvolutionApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'EvolutionApiError';
  }
}

interface EvolutionInstanceRow {
  name?: string;
  instanceName?: string;
  connectionStatus?: string;
  instance?: {
    instanceName?: string;
    status?: string;
    state?: string;
  };
}

@Injectable()
export class EvolutionClient {
  private readonly logger = new Logger(EvolutionClient.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async sendText(number: string, text: string): Promise<void> {
    const instance = await this.resolveInstance();
    const url = `${this.baseUrl()}/message/sendText/${encodeURIComponent(instance)}`;

    const response = await this.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: this.config.get('EVOLUTION_API_KEY', { infer: true }),
      },
      body: JSON.stringify({
        number,
        text,
        textMessage: { text },
        linkPreview: false,
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      this.logger.warn('Evolution sendText failed', { status: response.status });
      throw new EvolutionApiError(
        `Evolution sendText failed with status ${response.status}`,
        response.status,
      );
    }
  }

  private async resolveInstance(): Promise<string> {
    const configured = this.config.get('EVOLUTION_INSTANCE', { infer: true }).trim();
    if (configured) return configured;

    const rows = await this.fetchInstances();
    const connected = rows.find((row) => this.isConnected(row));
    const chosen = connected ?? rows[0];
    const name = chosen ? this.instanceName(chosen) : null;

    if (!name) {
      throw new EvolutionApiError('Nenhuma instancia da Evolution API encontrada');
    }

    return name;
  }

  private async fetchInstances(): Promise<EvolutionInstanceRow[]> {
    const response = await this.request(`${this.baseUrl()}/instance/fetchInstances`, {
      headers: { apikey: this.config.get('EVOLUTION_API_KEY', { infer: true }) },
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      throw new EvolutionApiError(
        `Evolution fetchInstances failed with status ${response.status}`,
        response.status,
      );
    }

    const body = (await response.json()) as unknown;
    if (Array.isArray(body)) return body as EvolutionInstanceRow[];
    if (body && typeof body === 'object' && Array.isArray((body as { instances?: unknown }).instances)) {
      return (body as { instances: EvolutionInstanceRow[] }).instances;
    }
    return [];
  }

  private instanceName(row: EvolutionInstanceRow): string | null {
    return row.instance?.instanceName ?? row.instanceName ?? row.name ?? null;
  }

  private isConnected(row: EvolutionInstanceRow): boolean {
    const status = (
      row.connectionStatus ??
      row.instance?.status ??
      row.instance?.state ??
      ''
    ).toLowerCase();
    return status === 'open' || status === 'connected';
  }

  private baseUrl(): string {
    return this.config.get('EVOLUTION_API_BASE_URL', { infer: true }).replace(/\/$/, '');
  }

  private async request(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, init);
    } catch (error) {
      const cause =
        error instanceof Error && 'cause' in error && error.cause instanceof Error
          ? error.cause.message
          : error instanceof Error
            ? error.message
            : 'fetch failed';
      this.logger.warn('Evolution API unreachable', { cause });
      throw new EvolutionApiError(`Evolution API unreachable: ${cause}`);
    }
  }
}
