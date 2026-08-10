export interface UserOut {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
}

export interface TokenOut {
  access_token: string;
  token_type: string;
  user: UserOut;
}

export interface RunOut {
  id: string;
  task: string;
  status: string;
  max_iterations: number;
  current_iteration: number;
  iterations_completed: number;
  passed: boolean | null;
  final_report: string | null;
  model: string | null;
  total_tokens: number;
  tokens_in: number;
  tokens_out: number;
  total_cost: number;
  error: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  trace_json: Record<string, unknown> | null;
}

export interface AgentSpec {
  id: string;
  role: string;
  system_prompt: string;
  depends_on: string[];
}

export interface Plan {
  reasoning?: string;
  agents: AgentSpec[];
}

export interface Verdict {
  passed?: boolean;
  score?: number;
  feedback?: string;
}

export interface IterationOut {
  iteration_number: number;
  plan: Plan | null;
  report: string | null;
  verdict: Verdict | null;
  trace: unknown | null;
  accepted: boolean | null;
  created_at: string;
}

export interface RunDetailOut extends RunOut {
  iterations: IterationOut[];
  events_count: number;
}

export interface RunListOut {
  runs: RunOut[];
  total: number;
  page: number;
  page_size: number;
}

export interface SynapseEvent {
  id: number;
  run_id: string;
  type: string;
  ts: number;
  payload: Record<string, unknown>;
}

export interface OrgOut {
  id: string;
  name: string;
  rate_limit_per_min: number;
  max_concurrent_runs: number;
  created_at: string;
  members: UserOut[];
}

export interface InviteOut {
  id: string;
  code: string;
  role: string;
  created_at: string;
  expires_at: string;
  used_at: string | null;
}

export interface ApiKeyOut {
  id: string;
  name: string;
  prefix: string;
  role: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export interface ApiKeyCreatedOut {
  id: string;
  name: string;
  prefix: string;
  key: string;
}

export interface UsageSummaryOut {
  days: number;
  total_runs: number;
  total_tokens: number;
  tokens_in: number;
  tokens_out: number;
  total_cost: number;
  runs_passed: number;
  per_day: { date: string; runs: number; tokens: number; cost: number }[];
  per_model: { model: string; runs: number; tokens_in: number; tokens_out: number; cost: number }[];
  per_status: { status: string; runs: number }[];
}
