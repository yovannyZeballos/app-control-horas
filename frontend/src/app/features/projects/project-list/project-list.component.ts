import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProjectService } from '../../../core/services/project.service';
import { Project } from '../../../core/models/project.model';
import { ProjectFormComponent } from '../project-form/project-form.component';

@Component({
  selector: 'app-project-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, ProjectFormComponent],
  template: `
    <div>
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Proyectos</h1>
          <p class="text-gray-500 text-sm mt-1">Gestiona tus proyectos y sus bolsas de horas</p>
        </div>
        <button class="btn-primary" (click)="openForm()">
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          Nuevo proyecto
        </button>
      </div>

      @if (showForm()) {
        <app-project-form
          [editProject]="selectedProject()"
          (saved)="onSaved()"
          (cancelled)="closeForm()"
          class="mb-6 block"
        />
      }

      @if (loading()) {
        <div class="text-center py-12 text-gray-400">Cargando proyectos...</div>
      } @else if (projects().length === 0) {
        <div class="card text-center py-12">
          <svg class="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2"/>
          </svg>
          <p class="text-gray-500 mb-4">No tienes proyectos aún</p>
          <button class="btn-primary" (click)="openForm()">Crear primer proyecto</button>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          @for (project of projects(); track project.id) {
            <div class="card hover:shadow-md transition-shadow">
              <div class="flex items-start justify-between mb-3">
                <div class="flex-1 min-w-0">
                  <h3 class="font-semibold text-gray-900 truncate">{{ project.name }}</h3>
                  <p class="text-sm text-gray-500 mt-1 line-clamp-2">
                    {{ project.description || 'Sin descripción' }}
                  </p>
                </div>
                <span [class]="project.is_active ? 'badge-success ml-2' : 'badge-danger ml-2'">
                  {{ project.is_active ? 'Activo' : 'Inactivo' }}
                </span>
              </div>

              <!-- Hours summary -->
              <div class="grid grid-cols-3 gap-2 mb-4 p-3 bg-gray-50 rounded-lg">
                <div class="text-center">
                  <p class="text-lg font-bold text-gray-900">{{ project.total_bag_hours || 0 | number:'1.0-1' }}</p>
                  <p class="text-xs text-gray-500">Total</p>
                </div>
                <div class="text-center">
                  <p class="text-lg font-bold text-green-600">{{ project.remaining_bag_hours || 0 | number:'1.0-1' }}</p>
                  <p class="text-xs text-gray-500">Disponibles</p>
                </div>
                <div class="text-center">
                  <p class="text-lg font-bold text-orange-600">
                    {{ ((project.total_bag_hours || 0) - (project.remaining_bag_hours || 0)) | number:'1.0-1' }}
                  </p>
                  <p class="text-xs text-gray-500">Usadas</p>
                </div>
              </div>

              <!-- Progress bar -->
              <div class="mb-4">
                <div class="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Consumo de horas</span>
                  <span>{{ getUsedPercent(project) }}%</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div class="h-2 rounded-full transition-all"
                    [class]="getProgressColor(project)"
                    [style.width.%]="getUsedPercent(project)">
                  </div>
                </div>
              </div>

              <div class="flex gap-2">
                <a [routerLink]="['/projects', project.id]" class="btn-primary flex-1 text-center text-xs py-1.5">
                  Ver detalle
                </a>
                <button (click)="editProject(project)" class="btn-secondary text-xs py-1.5 px-3">Editar</button>
                <button (click)="deleteProject(project)" class="btn-danger text-xs py-1.5 px-3">×</button>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ProjectListComponent implements OnInit {
  private projectService = inject(ProjectService);

  projects = signal<Project[]>([]);
  loading = signal(true);
  showForm = signal(false);
  selectedProject = signal<Project | null>(null);

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.loading.set(true);
    this.projectService.getProjects().subscribe({
      next: (p) => { this.projects.set(p); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  openForm(): void {
    this.selectedProject.set(null);
    this.showForm.set(true);
  }

  editProject(project: Project): void {
    this.selectedProject.set(project);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.selectedProject.set(null);
  }

  onSaved(): void {
    this.closeForm();
    this.loadProjects();
  }

  deleteProject(project: Project): void {
    if (!confirm(`¿Eliminar el proyecto "${project.name}"? Se eliminarán todos sus requerimientos.`)) return;
    this.projectService.deleteProject(project.id).subscribe({
      next: () => this.loadProjects(),
    });
  }

  getUsedPercent(project: Project): number {
    const total = Number(project.total_bag_hours || 0);
    if (total === 0) return 0;
    const used = total - Number(project.remaining_bag_hours || 0);
    return Math.min(100, Math.round((used / total) * 100));
  }

  getProgressColor(project: Project): string {
    const pct = this.getUsedPercent(project);
    if (pct >= 90) return 'bg-red-500';
    if (pct >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  }
}
