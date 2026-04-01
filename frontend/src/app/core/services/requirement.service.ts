import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Requirement } from '../models/requirement.model';

@Injectable({ providedIn: 'root' })
export class RequirementService {
  private readonly apiUrl = `${environment.apiUrl}/projects`;

  constructor(private http: HttpClient) {}

  getRequirements(projectId: number): Observable<Requirement[]> {
    return this.http.get<Requirement[]>(`${this.apiUrl}/${projectId}/requirements`);
  }

  getRequirement(projectId: number, id: number): Observable<Requirement> {
    return this.http.get<Requirement>(`${this.apiUrl}/${projectId}/requirements/${id}`);
  }

  createRequirement(projectId: number, data: { description: string; hours: number }): Observable<Requirement> {
    return this.http.post<Requirement>(`${this.apiUrl}/${projectId}/requirements`, data);
  }

  updateRequirement(projectId: number, id: number, data: Partial<{ description: string; hours: number }>): Observable<Requirement> {
    return this.http.put<Requirement>(`${this.apiUrl}/${projectId}/requirements/${id}`, data);
  }

  deleteRequirement(projectId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${projectId}/requirements/${id}`);
  }
}
