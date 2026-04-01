import { Project } from './project.model';
import { HourBag } from './hour-bag.model';

export interface RequirementDeduction {
  bag_id: number;
  hours_deducted: number;
  hourly_rate: number;
  amount: number;
}

export interface ReportRequirement {
  id: number;
  code: string;
  description: string;
  planned_hours: number;
  hours_consumed: number;
  amount_consumed: number;
  deductions: RequirementDeduction[];
  created_at: string;
}

export interface ReportBag extends HourBag {
  used_hours: number;
  used_amount: number;
  total_amount: number;
  remaining_amount: number;
}

export interface ReportSummary {
  total_planned_hours: number;
  total_hours_in_bags: number;
  total_remaining_hours: number;
  total_consumed_hours: number;
  total_consumed_amount: number;
  total_remaining_amount: number;
  total_bag_amount: number;
}

export interface ProjectReport {
  project: Project;
  requirements: ReportRequirement[];
  bags: ReportBag[];
  summary: ReportSummary;
}
