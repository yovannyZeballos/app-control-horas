import { ChangeDetectionStrategy, Component, computed, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RequirementService } from '../../../core/services/requirement.service';
import { Requirement } from '../../../core/models/requirement.model';
import { Project } from '../../../core/models/project.model';
import { RequirementFormComponent } from '../requirement-form/requirement-form.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-requirement-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RequirementFormComponent, ConfirmDialogComponent],
  template: `
    <div>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold text-gray-900">Requerimientos</h2>
        <button class="btn-primary text-sm" (click)="openForm()">
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          Agregar
        </button>
      </div>

      @if (showForm()) {
        <app-requirement-form
          [projectId]="projectId"
          [editRequirement]="selectedReq()"
          [requirementPrefix]="project?.requirement_prefix || 'RQ'"
          [requirementCounter]="currentCounter()"
          (saved)="onSaved()"
          (cancelled)="closeForm()"
          class="mb-4 block"
        />
      }

      <div class="card p-0 overflow-hidden">
        @if (loading()) {
          <div class="text-center py-8 text-gray-400">Cargando requerimientos...</div>
        } @else if (requirements().length === 0) {
          <div class="text-center py-8">
            <p class="text-gray-500">No hay requerimientos. Agrega el primero.</p>
          </div>
        } @else {
          <table class="min-w-full">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="table-header">Código</th>
                <th class="table-header">Descripción</th>
                <th class="table-header text-right">Horas planificadas</th>
                <th class="table-header text-right">Horas consumidas</th>
                <th class="table-header text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              @for (req of pagedRequirements(); track req.id) {
                <tr class="hover:bg-gray-50">
                  <td class="table-cell">
                    <span class="font-mono text-xs bg-gray-100 px-2 py-1 rounded font-medium">{{ req.code }}</span>
                  </td>
                  <td class="table-cell">{{ req.description }}</td>
                  <td class="table-cell text-right font-medium">{{ req.hours | number:'1.0-2' }}h</td>
                  <td class="table-cell text-right">
                    <span [class]="getHoursClass(req)">
                      {{ req.hours_deducted | number:'1.0-2' }}h
                    </span>
                  </td>
                  <td class="table-cell text-right">
                    <div class="flex items-center justify-end gap-2">
                      <button (click)="editReq(req)" class="text-sm text-primary-600 hover:underline">Editar</button>
                      <button (click)="confirmDelete(req)" class="text-sm text-red-600 hover:underline">Eliminar</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
            <tfoot class="bg-gray-50 border-t border-gray-200">
              <tr>
                <td colspan="2" class="table-cell font-semibold">Total</td>
                <td class="table-cell text-right font-bold">{{ totalPlanned() | number:'1.0-2' }}h</td>
                <td class="table-cell text-right font-bold">{{ totalConsumed() | number:'1.0-2' }}h</td>
                <td></td>
              </tr>
            </tfoot>
          </table>

          <!-- Pagination -->
          @if (totalPages() > 1) {
            <div class="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-white">
              <span class="text-sm text-gray-500">
                Mostrando {{ pageStart() }}–{{ pageEnd() }} de {{ requirements().length }} requerimientos
              </span>
              <div class="flex items-center gap-1">
                <button
                  (click)="prevPage()"
                  [disabled]="currentPage() === 1"
                  class="px-2 py-1 text-sm rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  ‹
                </button>
                @for (page of pageNumbers(); track page) {
                  <button
                    (click)="goToPage(page)"
                    [class]="page === currentPage()
                      ? 'px-3 py-1 text-sm rounded border border-primary-600 bg-primary-600 text-white font-medium'
                      : 'px-3 py-1 text-sm rounded border border-gray-300 text-gray-600 hover:bg-gray-50'">
                    {{ page }}
                  </button>
                }
                <button
                  (click)="nextPage()"
                  [disabled]="currentPage() === totalPages()"
                  class="px-2 py-1 text-sm rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  ›
                </button>
              </div>
            </div>
          }
        }
      </div>

      <!-- Confirm delete dialog -->
      <app-confirm-dialog
        [visible]="showDeleteDialog()"
        title="Eliminar requerimiento"
        [message]="deleteDialogMessage()"
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        type="danger"
        (confirmed)="onDeleteConfirmed()"
        (cancelled)="showDeleteDialog.set(false)"
      />
    </div>
  `,
})
export class RequirementListComponent implements OnInit {
  @Input({ required: true }) projectId!: number;
  @Input() project: Project | null = null;
  @Output() changed = new EventEmitter<void>();

  private requirementService = inject(RequirementService);

  readonly pageSize = 10;

  requirements = signal<Requirement[]>([]);
  loading = signal(true);
  showForm = signal(false);
  selectedReq = signal<Requirement | null>(null);
  currentCounter = signal(0);
  showDeleteDialog = signal(false);
  reqToDelete = signal<Requirement | null>(null);
  deleteDialogMessage = signal('');
  currentPage = signal(1);

  totalPlanned = signal(0);
  totalConsumed = signal(0);

  totalPages = computed(() => Math.ceil(this.requirements().length / this.pageSize));
  pageStart = computed(() => (this.currentPage() - 1) * this.pageSize + 1);
  pageEnd = computed(() => Math.min(this.currentPage() * this.pageSize, this.requirements().length));
  pagedRequirements = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.requirements().slice(start, start + this.pageSize);
  });
  pageNumbers = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));

  ngOnInit(): void {
    this.currentCounter.set(this.project?.requirement_counter ?? 0);
    this.loadRequirements();
  }

  loadRequirements(): void {
    this.loading.set(true);
    this.requirementService.getRequirements(this.projectId).subscribe({
      next: (reqs) => {
        this.requirements.set(reqs);
        this.currentPage.set(1);
        this.totalPlanned.set(reqs.reduce((s, r) => s + Number(r.hours), 0));
        this.totalConsumed.set(reqs.reduce((s, r) => s + Number(r.hours_deducted || 0), 0));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
  }

  prevPage(): void {
    if (this.currentPage() > 1) this.currentPage.update(p => p - 1);
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) this.currentPage.update(p => p + 1);
  }

  openForm(): void {
    this.selectedReq.set(null);
    this.showForm.set(true);
  }

  editReq(req: Requirement): void {
    this.selectedReq.set(req);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.selectedReq.set(null);
  }

  onSaved(): void {
    // Increment local counter preview so next form shows the correct next code
    if (!this.selectedReq()) {
      this.currentCounter.update(c => c + 1);
    }
    this.closeForm();
    this.loadRequirements();
    this.changed.emit();
  }

  deleteReq(req: Requirement): void {
    if (!confirm(`¿Eliminar el requerimiento "${req.code}"? Las horas serán devueltas a las bolsas.`)) return;
    this.requirementService.deleteRequirement(this.projectId, req.id).subscribe({
      next: () => { this.loadRequirements(); this.changed.emit(); },
    });
  }

  confirmDelete(req: Requirement): void {
    this.reqToDelete.set(req);
    this.deleteDialogMessage.set(
      `¿Deseas eliminar el requerimiento ${req.code} — "${req.description}"? Las horas serán devueltas a las bolsas correspondientes.`
    );
    this.showDeleteDialog.set(true);
  }

  onDeleteConfirmed(): void {
    const req = this.reqToDelete();
    if (!req) return;
    this.showDeleteDialog.set(false);
    this.requirementService.deleteRequirement(this.projectId, req.id).subscribe({
      next: () => { this.reqToDelete.set(null); this.loadRequirements(); this.changed.emit(); },
    });
  }

  getHoursClass(req: Requirement): string {
    const consumed = Number(req.hours_deducted || 0);
    const planned = Number(req.hours);
    if (consumed >= planned) return 'text-orange-600 font-medium';
    if (consumed > 0) return 'text-blue-600';
    return 'text-gray-400';
  }
}
