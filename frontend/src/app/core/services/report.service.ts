import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ProjectReport } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly apiUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  getProjectReport(projectId: number): Observable<ProjectReport> {
    return this.http.get<ProjectReport>(`${this.apiUrl}/projects/${projectId}`);
  }

  getPublicProjectReport(projectId: number): Observable<ProjectReport> {
    return this.http.get<ProjectReport>(`${this.apiUrl}/public/${projectId}`);
  }
}
