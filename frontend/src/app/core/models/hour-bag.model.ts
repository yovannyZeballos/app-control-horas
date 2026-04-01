export interface HourBag {
  id: number;
  project_id: number;
  total_hours: number;
  remaining_hours: number;
  hourly_rate: number;
  description?: string;
  created_at: string;
  updated_at: string;
}
