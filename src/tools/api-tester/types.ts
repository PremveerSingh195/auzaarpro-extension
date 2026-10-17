/**
 * API Tester Types & Interfaces
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface KeyValueParam {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export type BodyType = 'none' | 'json' | 'raw' | 'form-data' | 'urlencoded';

export interface ApiRequest {
  method: HttpMethod;
  url: string;
  params: KeyValueParam[];
  headers: KeyValueParam[];
  bodyType: BodyType;
  bodyContent: string;
}

export interface ApiResponse {
  status: number;
  statusText: string;
  headers: [string, string][];
  data: string;
  timeMs: number;
  sizeBytes: number;
  isJson: boolean;
  contentType: string;
}

export interface ApiHistoryItem {
  id: string;
  timestamp: number;
  method: HttpMethod;
  url: string;
  status?: number;
  timeMs?: number;
  params: KeyValueParam[];
  headers: KeyValueParam[];
  bodyType: BodyType;
  bodyContent: string;
}

export const DEFAULT_API_REQUEST: ApiRequest = {
  method: 'GET',
  url: 'https://kitsu.io/api/edge/anime?page[limit]=5',
  params: [],
  headers: [
    { id: 'h-1', key: 'Accept', value: 'application/vnd.api+json', enabled: true },
  ],
  bodyType: 'none',
  bodyContent: '{\n  \n}',
};
