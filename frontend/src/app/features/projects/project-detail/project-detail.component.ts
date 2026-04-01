import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProjectService } from '../../../core/services/project.service';
import { Project } from '../../../core/models/project.model';
import { RequirementListComponent } from '../../requirements/requirement-list/requirement-list.component';
import { HourBagListComponent } from '../../hour-bags/hour-bag-list/hour-bag-list.component';

type Tab = 'requirements' | 'hour-bags';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, RequirementListComponent, HourBagListComponent],
  template: `
    <div>
      <!-- Breadcrumb -->
      <nav class="text-sm text-gray-500 mb-4">
        <a routerLink="/projects" class="hover:text-primary-600">Proyectos</a>
        <span class="mx-2">/</span>
        <span class="text-gray-900">{{ project()?.name }}</span>
      </nav>

      @if (loading()) {
        <div class="text-center py-12 text-gray-400">Cargando proyecto...</div>
      } @else if (project()) {
        <!-- Header -->
        <div class="flex items-start justify-between mb-6">
          <div>
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-bold text-gray-900">{{ project()!.name }}</h1>
              <span [class]="project()!.is_active ? 'badge-success' : 'badge-danger'">
                {{ project()!.is_active ? 'Activo' : 'Inactivo' }}
              </span>
            </div>
            @if (project()!.description) {
              <p class="text-gray-500 mt-1">{{ project()!.description }}</p>
            }
          </div>
          <a [routerLink]="['/reports', projectId()]" class="btn-secondary flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Ver reporte
          </a>
        </div>

        <!-- Hours summary cards -->
        <div class="grid grid-cols-3 gap-4 mb-6">
          <div class="card text-center">
            <p class="text-3xl font-bold text-gray-900">{{ project()!.total_bag_hours || 0 | number:'1.0-1' }}</p>
            <p class="text-sm text-gray-500 mt-1">Horas totales</p>
          </div>
          <div class="card text-center">
            <p class="text-3xl font-bold text-green-600">{{ project()!.remaining_bag_hours || 0 | number:'1.0-1' }}</p>
            <p class="text-sm text-gray-500 mt-1">Horas disponibles</p>
          </div>
          <div class="card text-center">
            <p class="text-3xl font-bold text-orange-600">
              {{ ((project()!.total_bag_hours || 0) - (project()!.remaining_bag_hours || 0)) | number:'1.0-1' }}
            </p>
            <p class="text-sm text-gray-500 mt-1">Horas consumidas</p>
          </div>
        </div>

        <!-- Tabs -->
        <div class="border-b border-gray-200 mb-6">
          <nav class="-mb-px flex gap-6">
            <button (click)="activeTab.set('requirements')"
              [class]="activeTab() === 'requirements'
                ? 'border-b-2 border-primary-600 text-primary-700 pb-3 text-sm font-medium'
                : 'text-gray-500 hover:text-gray-700 pb-3 text-sm'">
              Requerimientos
            </button>
            <button (click)="activeTab.set('hour-bags')"
              [class]="activeTab() === 'hour-bags'
                ? 'border-b-2 border-primary-600 text-primary-700 pb-3 text-sm font-medium'
                : 'text-gray-500 hover:text-gray-700 pb-3 text-sm'">
              Bolsas de Horas
            </button>
          </nav>
        </div>

        @if (activeTab() === 'requirements') {
          <app-requirement-list [projectId]="projectId()" [project]="project()" (changed)="reloadProject()"/>
        }
        @if (activeTab() === 'hour-bags') {
          <app-hour-bag-list [projectId]="projectId()" (changed)="reloadProject()"/>
        }
      }
    </div>
  `,
})
export class ProjectDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private projectService = inject(ProjectService);

  projectId = signal(0);
  project = signal<Project | null>(null);
  loading = signal(true);
  activeTab = signal<Tab>('requirements');

  ngOnInit(): void {
    const id = parseInt(this.route.snapshot.paramMap.get('id') || '0');
    this.projectId.set(id);
    this.loadProject();
  }

  loadProject(): void {
    this.loading.set(true);
    this.projectService.getProject(this.projectId()).subscribe({
      next: (p) => { this.project.set(p); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  reloadProject(): void {
    this.loadProject();
  }
}
