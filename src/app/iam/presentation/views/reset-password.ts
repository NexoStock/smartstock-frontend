import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AlertBanner } from '../../../shared/presentation/components/alert-banner';
import { AuthLayout } from '../../../shared/presentation/components/auth-layout';
import { FormField } from '../../../shared/presentation/components/form-field';
import { IamStore } from '../../application/iam.store';

@Component({
  selector: 'app-reset-password',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    TranslatePipe,
    AlertBanner,
    AuthLayout,
    FormField
  ],
  template: `
    <app-auth-layout>
      @if (!token) {
        <section class="sent">
          <h1>{{ 'iam.resetPassword.invalidTitle' | translate }}</h1>
          <p class="ss-muted">
            {{ 'iam.resetPassword.invalidLink' | translate }}
          </p>
          <a mat-flat-button routerLink="/sign-in">
            {{ 'iam.forgotPassword.back' | translate }}
          </a>
        </section>
      } @else if (success()) {
        <section class="sent">
          <h1>{{ 'iam.resetPassword.successTitle' | translate }}</h1>
          <p class="ss-muted">
            {{ 'iam.resetPassword.successText' | translate }}
          </p>
          <a mat-flat-button routerLink="/sign-in">
            {{ 'iam.resetPassword.goSignIn' | translate }}
          </a>
        </section>
      } @else {
        <h1>{{ 'iam.resetPassword.title' | translate }}</h1>

        <p class="ss-muted">
          {{ 'iam.resetPassword.subtitle' | translate }}
        </p>

        @if (failed()) {
          <app-alert-banner tone="error">
            {{ 'iam.resetPassword.failed' | translate }}
          </app-alert-banner>
        }

        <form [formGroup]="form" (ngSubmit)="send()" novalidate>

          <app-form-field
            [id]="'newPassword'"
            [label]="'iam.field.password' | translate"
            [error]="passwordError()">

            <input
              id="newPassword"
              class="ss-input"
              type="password"
              formControlName="newPassword"
              autocomplete="new-password"
              [attr.aria-invalid]="!!passwordError()"
            />
          </app-form-field>

          <app-form-field
            [id]="'confirmPassword'"
            [label]="'iam.resetPassword.confirmPassword' | translate"
            [error]="confirmPasswordError()">

            <input
              id="confirmPassword"
              class="ss-input"
              type="password"
              formControlName="confirmPassword"
              autocomplete="new-password"
              [attr.aria-invalid]="!!confirmPasswordError()"
            />
          </app-form-field>

          <button
            mat-flat-button
            type="submit"
            class="full"
            [disabled]="store.loading()">

            {{ 'iam.resetPassword.submit' | translate }}
          </button>
        </form>

        <p class="switch">
          <a routerLink="/sign-in">
            {{ 'iam.forgotPassword.back' | translate }}
          </a>
        </p>
      }
    </app-auth-layout>
  `,
  styles: `
    .full {
      width: 100%;
    }

    .switch {
      text-align: center;
      margin-top: 1.25rem;
    }

    .sent {
      display: grid;
      gap: 0.75rem;
    }
  `,
})
export class ResetPassword {
  protected readonly store = inject(IamStore);
  private readonly translate = inject(TranslateService);

  protected readonly token =
    inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';

  protected readonly success = signal(false);
  protected readonly failed = signal(false);
  private readonly submitted = signal(false);

  protected readonly form = new FormGroup({
    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(72)
      ]
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  protected passwordError(): string {
    if (!this.submitted()) return '';

    const control = this.form.controls.newPassword;

    if (control.hasError('required')) {
      return this.translate.instant('iam.resetPassword.passwordRequired');
    }

    if (control.hasError('minlength') || control.hasError('maxlength')) {
      return this.translate.instant('iam.resetPassword.passwordError');
    }

    return '';
  }

  protected confirmPasswordError(): string {
    if (!this.submitted()) return '';

    const control = this.form.controls.confirmPassword;

    if (control.hasError('required')) {
      return this.translate.instant('iam.resetPassword.confirmRequired');
    }

    if (control.value !== this.form.controls.newPassword.value) {
      return this.translate.instant('iam.resetPassword.passwordMismatch');
    }

    return '';
  }

  protected send(): void {
    this.submitted.set(true);
    this.failed.set(false);

    if (
      !this.token ||
      this.form.invalid ||
      this.form.controls.newPassword.value !==
        this.form.controls.confirmPassword.value
    ) {
      return;
    }

    this.store.resetPassword(
      this.token,
      this.form.controls.newPassword.value
    ).subscribe((ok) => {
      if (ok) {
        this.success.set(true);
      } else {
        this.failed.set(true);
      }
    });
  }
}