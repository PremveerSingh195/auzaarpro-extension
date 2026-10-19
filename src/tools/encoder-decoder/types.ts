export type EncoderFormat =
  | 'base64'
  | 'url'
  | 'html'
  | 'hex'
  | 'unicode'
  | 'md5'
  | 'sha1'
  | 'sha256'
  | 'json'
  | 'binary'
  | 'jwt';

export type EncoderMode = 'encode' | 'decode';

export interface FormatMetadata {
  id: EncoderFormat;
  label: string;
  supportsDecode: boolean;
  encodeLabel?: string;
  decodeLabel?: string;
  placeholderEncode: string;
  placeholderDecode: string;
}

export interface ProcessResult {
  output: string;
  error?: string;
  metadata?: {
    inputBytes: number;
    outputBytes: number;
    jwtHeader?: any;
    jwtPayload?: any;
    jwtExpired?: boolean;
    jwtExpFormatted?: string;
  };
}
