import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HourBagService } from '../../../core/services/hour-bag.service';
import { HourBag } from '../../../core/models/hour-bag.model';
import { HourBagFormComponent } from '../hour-bag-form/hour-bag-form.component';

@Component({
  selector: 'app-hour-bag-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, HourBagFormComponent],
  template: `
    <div>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold text-gray-900">Bolsas de Horas</h2>
        <button class="btn-primary text-sm" (click)="openForm()">
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          Nueva bolsa
        </button>
      </div>

      @if (showForm()) {
        <app-hour-bag-form
          [projectId]="projectId"
          [editBag]="selectedBag()"
          (saved)="onSaved()"
          (cancelled)="closeForm()"
          class="mb-4 block"
        />
      }

      <div class="card p-0 overflow-hidden">
        @if (loading()) {
          <div class="text-center py-8 text-gray-400">Cargando bolsas...</div>
        } @else if (bags().length === 0) {
          <div class="text-center py-8">
            <p class="text-gray-500">No hay bolsas de horas. Agrega la primera.</p>
            <p class="text-xs text-gray-400 mt-2">Las horas se descontarán de las bolsas más antiguas primero.</p>
          </div>
        } @else {
          <table class="min-w-full">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="table-header">Descripción</th>
                <th class="table-header text-right">Horas totales</th>
                <th class="table-header text-right">Horas usadas</th>
                <th class="table-header text-right">Horas disponibles</th>
                <th class="table-header text-right">Valor/hora</th>
                <th class="table-header text-right">Monto total</th>
                <th class="table-header">Creada</th>
                <th class="table-header text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              @for (bag of bags(); track bag.id) {
                <tr class="hover:bg-gray-50">
                  <td class="table-cell">{{ bag.description || '—' }}</td>
                  <td class="table-cell text-right font-medium">{{ bag.total_hours | number:'1.0-2' }}h</td>
                  <td class="table-cell text-right text-orange-600">
                    {{ getUsedHours(bag) | number:'1.0-2' }}h
                  </td>
                  <td class="table-cell text-right">
                    <span [class]="bag.remaining_hours <= 0 ? 'text-red-600 font-bold' : 'text-green-600 font-medium'">
                      {{ bag.remaining_hours | number:'1.0-2' }}h
                    </span>
                  </td>
                  <td class="table-cell text-right">S/ {{ bag.hourly_rate | number:'1.2-2' }}</td>
                  <td class="table-cell text-right font-medium">
                    S/ {{ (bag.total_hours * bag.hourly_rate) | number:'1.2-2' }}
                  </td>
                  <td class="table-cell text-gray-500 text-xs">{{ bag.created_at | date:'dd/MM/yyyy' }}</td>
                  <td class="table-cell text-right">
                    <div class="flex items-center justify-end gap-2">
                      <button (click)="editBag(bag)" class="text-sm text-primary-600 hover:underline">Editar</button>
                      <button (click)="deleteBag(bag)" class="text-sm text-red-600 hover:underline">Eliminar</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class HourBagListComponent implements OnInit {
  @Input({ required: true }) projectId!: number;
  @Output() changed = new EventEmitter<void>();

  private hourBagService = inject(HourBagService);

  bags = signal<HourBag[]>([]);
  loading = signal(true);
  showForm = signal(false);
  selectedBag = signal<HourBag | null>(null);

  ngOnInit(): void {
    this.loadBags();
  }

  loadBags(): void {
    this.loading.set(true);
    this.hourBagService.getHourBags(this.projectId).subscribe({
      next: (bags) => { this.bags.set(bags); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  openForm(): void {
    this.selectedBag.set(null);
    this.showForm.set(true);
  }

  editBag(bag: HourBag): void {
    this.selectedBag.set(bag);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.selectedBag.set(null);
  }

  onSaved(): void {
    this.closeForm();
    this.loadBags();
    this.changed.emit();
  }

  deleteBag(bag: HourBag): void {
    if (!confirm(`¿Eliminar esta bolsa de horas?`)) return;
    this.hourBagService.deleteHourBag(this.projectId, bag.id).subscribe({
      next: () => { this.loadBags(); this.changed.emit(); },
      error: (err) => alert(err.error?.message || 'Error al eliminar'),
    });
  }

  getUsedHours(bag: HourBag): number {
    return Number(bag.total_hours) - Number(bag.remaining_hours);
  }
}
