export interface OpenRouterConnection {
  session: number;
  method: 'key' | 'sign-in';
}

export interface OpenRouterExchange {
  kind: 'exchange';
  code: string;
  verifier: string;
  state: string;
  startedAt: number;
}

export type OpenRouterSignInReturn = OpenRouterExchange | { kind: 'declined' | 'invalid' };
