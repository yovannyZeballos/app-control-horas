import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HourBag } from '../models/hour-bag.model';

@Injectable({ providedIn: 'root' })
export class HourBagService {
  private readonly apiUrl = `${environment.apiUrl}/projects`;

  constructor(private http: HttpClient) {}

  getHourBags(projectId: number): Observable<HourBag[]> {
    return this.http.get<HourBag[]>(`${this.apiUrl}/${projectId}/hour-bags`);
  }

  getHourBag(projectId: number, id: number): Observable<HourBag> {
    return this.http.get<HourBag>(`${this.apiUrl}/${projectId}/hour-bags/${id}`);
  }

  createHourBag(projectId: number, data: { totalHours: number; hourlyRate: number; description?: string }): Observable<HourBag> {
    return this.http.post<HourBag>(`${this.apiUrl}/${projectId}/hour-bags`, data);
  }

  updateHourBag(projectId: number, id: number, data: Partial<{ totalHours: number; hourlyRate: number; description: string }>): Observable<HourBag> {
    return this.http.put<HourBag>(`${this.apiUrl}/${projectId}/hour-bags/${id}`, data);
  }

  deleteHourBag(projectId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${projectId}/hour-bags/${id}`);
  }
}
