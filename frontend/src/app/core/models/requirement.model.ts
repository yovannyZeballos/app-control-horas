export interface Requirement {
  id: number;
  project_id: number;
  code: string;
  description: string;
  hours: number;
  hours_deducted?: number;
  created_at: string;
  updated_at: string;
}
