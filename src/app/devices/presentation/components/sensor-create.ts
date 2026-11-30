import { Clipboard } from '@angular/cdk/clipboard';
import { Component, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AlertBanner } from '../../../shared/presentation/components/alert-banner';
import { FormField } from '../../../shared/presentation/components/form-field';
import { DevicesStore } from '../../application/devices.store';
import { SensorKeyResource } from '../../infrastructure/sensor.resource';

@Component({
  selector: 'app-sensor-create',
  imports: [ReactiveFormsModule, MatButtonModule, TranslatePipe, AlertBanner, FormField],
  template: `
    <section class="sensor-create">
      @if (!formOpen()) {
        <div class="prompt">
          <div>
            <h2>{{ 'devices.sensorCreate.promptTitle' | translate }}</h2>
            <p>{{ 'devices.sensorCreate.promptDescription' | translate }}</p>
          </div>
          <div class="ss-actions">
          @if (registration()) {
            <button mat-button type="button" (click)="showKey()">
              {{ 'devices.sensorCreate.viewKey' | translate }}
            </button>
          }
          <button mat-stroked-button type="button" (click)="openForm()">
            {{ 'devices.sensorCreate.open' | translate }}
          </button>
        </div>
        </div>
      } @else {
        <div class="ss-card ss-form">
          @if (registration(); as sensor) {
            <app-alert-banner tone="success">
              {{ 'devices.sensorCreate.success' | translate }}
            </app-alert-banner>

            <div class="key-panel">
              <strong>{{ 'devices.sensorCreate.keyTitle' | translate }}</strong>
              <code class="key-value">{{ sensor.claveDispositivo }}</code>
              <small>{{ 'devices.sensorCreate.keyNote' | translate }}</small>

              <div class="ss-actions">
                <button mat-stroked-button type="button" (click)="copyKey()">
                  {{ (copied() ? 'devices.sensorCreate.copied' : 'devices.sensorCreate.copy') | translate }}
                </button>
                <button mat-flat-button type="button" (click)="finish()">
                  {{ 'devices.sensorCreate.finish' | translate }}
                </button>
              </div>
            </div>
          } @else {
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <h2 class="h2">{{ 'devices.sensorCreate.title' | translate }}</h2>

              @if (error() === 'duplicate') {
                <app-alert-banner tone="error">
                  {{ 'devices.sensorCreate.duplicate' | translate }}
                </app-alert-banner>
              }

              @if (error() === 'generic') {
                <app-alert-banner tone="error">
                  {{ 'devices.sensorCreate.generic' | translate }}
                </app-alert-banner>
              }

              <app-form-field
                [id]="'sensor-code'"
                [label]="'devices.sensorCreate.code' | translate"
                [error]="codeError()"
              >
                <input
                  id="sensor-code"
                  class="ss-input"
                  formControlName="code"
                  maxlength="60"
                  autocomplete="off"
                  [placeholder]="'devices.sensorCreate.codePlaceholder' | translate"
                  [attr.aria-invalid]="!!codeError()"
                  [attr.aria-describedby]="codeError() ? 'sensor-code-error' : null"
                />
              </app-form-field>

              <div class="ss-actions">
                <button mat-button type="button" (click)="finish()">
                  {{ 'devices.sensorCreate.cancel' | translate }}
                </button>

                <button mat-flat-button type="submit" [disabled]="store.loading()">
                  {{ 'devices.sensorCreate.submit' | translate }}
                </button>
              </div>
            </form>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .sensor-create { display: block; margin: 1rem 0; }
    .prompt {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1rem;
      border: 1px dashed #cbd5e1;
      border-radius: 0.75rem;
    }
    .prompt h2 { font-size: 1rem; margin: 0; }
    .prompt p { margin: 0.35rem 0 0; color: #64748b; font-size: 0.85rem; }
    .ss-form { margin-top: 0.75rem; }
    .h2 { font-size: 1.05rem; margin: 0 0 1rem; }
    .key-panel {
      display: grid;
      gap: 0.75rem;
      padding: 1rem;
      background: #f5f9fd;
      border-radius: 0.7rem;
    }
    .key-value {
      overflow-wrap: anywhere;
      white-space: pre-wrap;
      font-size: 0.95rem;
      font-weight: 600;
    }
  `,
})
export class SensorCreate {
  protected readonly store = inject(DevicesStore);
  private readonly clipboard = inject(Clipboard);
  private readonly translate = inject(TranslateService);

  readonly registered = output<SensorKeyResource>();

  protected readonly formOpen = signal(false);
  protected readonly registration = signal<SensorKeyResource | null>(null);
  protected readonly error = signal<'duplicate' | 'generic' | null>(null);
  protected readonly copied = signal(false);

  protected readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(60)],
    }),
  });

  protected codeError(): string {
    const control = this.form.controls.code;

    if (!(control.touched || control.dirty)) return '';

    if (control.hasError('required')) {
      return this.translate.instant('devices.sensorCreate.required');
    }

    if (control.hasError('maxlength')) {
      return this.translate.instant('devices.sensorCreate.maxLength');
    }

    return '';
  }

  protected openForm(): void {
    this.formOpen.set(true);
    this.registration.set(null);
    this.form.reset();
    this.error.set(null);
    this.copied.set(false);
  }

  protected showKey(): void {
    if (!this.registration()) return;
    this.formOpen.set(true);
    this.copied.set(false);
    this.error.set(null);
  }

  protected finish(): void {
    this.formOpen.set(false);
    this.form.reset();
    this.registration.set(null);
    this.error.set(null);
    this.copied.set(false);
  }

  protected copyKey(): void {
    const key = this.registration()?.claveDispositivo;

    if (key) {
      this.copied.set(this.clipboard.copy(key));
    }
  }

  protected submit(): void {
    this.error.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) return;

    const code = this.form.controls.code.value.trim();

    if (!code) {
      this.form.controls.code.setErrors({ required: true });
      return;
    }

    if (code.length > 60) {
      this.form.controls.code.setErrors({ maxlength: true });
      return;
    }

    this.form.controls.code.setValue(code);

    this.store.registerSensor(code).subscribe((result) => {
      if (result.ok) {
        this.registration.set(result.value);
        this.registered.emit(result.value);
      } else if (result.error.code === 'DEVICE_CODE_ALREADY_REGISTERED') {
        this.error.set('duplicate');
      } else {
        this.error.set('generic');
      }
    });
  }
}