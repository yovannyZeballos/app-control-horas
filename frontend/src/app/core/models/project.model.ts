export interface Project {
  id: number;
  name: string;
  description?: string;
  user_id: number;
  owner_name?: string;
  requirement_prefix: string;
  requirement_counter: number;
  is_active: boolean;
  total_bag_hours?: number;
  remaining_bag_hours?: number;
  created_at: string;
  updated_at: string;
}
