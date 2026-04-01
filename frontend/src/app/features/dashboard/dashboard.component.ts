import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ProjectService } from '../../core/services/project.service';
import { Project } from '../../core/models/project.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink],
  template: `
    <div>
      <div class="mb-8">
        <h1 class="text-2xl font-bold text-gray-900">
          Bienvenido, {{ currentUser()?.name }}
        </h1>
        <p class="text-gray-500 mt-1">Resumen de actividades y horas</p>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div class="card">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2"/>
              </svg>
            </div>
            <div>
              <p class="text-2xl font-bold text-gray-900">{{ projects().length }}</p>
              <p class="text-sm text-gray-500">Proyectos</p>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <div>
              <p class="text-2xl font-bold text-gray-900">{{ totalBagHours() }}</p>
              <p class="text-sm text-gray-500">Horas en bolsas</p>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
              <svg class="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>
              </svg>
            </div>
            <div>
              <p class="text-2xl font-bold text-gray-900">{{ totalConsumedHours() }}</p>
              <p class="text-sm text-gray-500">Horas consumidas</p>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
              </svg>
            </div>
            <div>
              <p class="text-2xl font-bold text-gray-900">{{ totalRemainingHours() }}</p>
              <p class="text-sm text-gray-500">Horas disponibles</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent projects -->
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-gray-900">Proyectos recientes</h2>
          <a routerLink="/projects" class="text-sm text-primary-600 hover:underline">Ver todos</a>
        </div>

        @if (loading()) {
          <div class="text-center py-8 text-gray-400">Cargando...</div>
        } @else if (projects().length === 0) {
          <div class="text-center py-8">
            <p class="text-gray-500 mb-4">No tienes proyectos aún</p>
            <a routerLink="/projects" class="btn-primary">Crear primer proyecto</a>
          </div>
        } @else {
          <div class="divide-y divide-gray-100">
            @for (project of projects().slice(0, 5); track project.id) {
              <div class="py-3 flex items-center justify-between">
                <div>
                  <p class="text-sm font-medium text-gray-900">{{ project.name }}</p>
                  <p class="text-xs text-gray-500">{{ project.description || 'Sin descripción' }}</p>
                </div>
                <div class="flex items-center gap-4 text-xs text-gray-500">
                  <span>{{ project.remaining_bag_hours || 0 | number:'1.0-1' }}h disponibles</span>
                  <a [routerLink]="['/projects', project.id]" class="text-primary-600 hover:underline">Ver</a>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private projectService = inject(ProjectService);

  currentUser = this.authService.currentUser;
  projects = signal<Project[]>([]);
  loading = signal(true);

  totalBagHours = signal(0);
  totalConsumedHours = signal(0);
  totalRemainingHours = signal(0);

  ngOnInit(): void {
    this.projectService.getProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.totalBagHours.set(projects.reduce((sum, p) => sum + Number(p.total_bag_hours || 0), 0));
        this.totalRemainingHours.set(projects.reduce((sum, p) => sum + Number(p.remaining_bag_hours || 0), 0));
        this.totalConsumedHours.set(this.totalBagHours() - this.totalRemainingHours());
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
