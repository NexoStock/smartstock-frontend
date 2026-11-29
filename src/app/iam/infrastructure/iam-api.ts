import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BaseApi } from '../../shared/infrastructure/base-api';
import { UserSession } from '../domain/model/user-session.entity';
import { AuthAssembler } from './auth.assembler';
import {
  MessageResource,
  RegisterRequest,
  ResetPasswordRequest,
  SessionResource
} from './auth.resource';

@Injectable({ providedIn: 'root' })
export class IamApi extends BaseApi {
  private readonly url = `${this.baseUrl}${environment.endpoints.auth}`;
  private readonly assembler = new AuthAssembler();

  login(email: string, password: string): Observable<UserSession> {
    return this.http
      .post<SessionResource>(`${this.url}/login`, { email, password })
      .pipe(map((r) => this.assembler.toSessionFromResource(r)));
  }

  register(request: RegisterRequest): Observable<UserSession> {
    return this.http
      .post<SessionResource>(`${this.url}/register`, request)
      .pipe(map((r) => this.assembler.toSessionFromResource(r)));
  }

  forgotPassword(email: string): Observable<MessageResource> {
    return this.http.post<MessageResource>(
      `${this.url}/forgot-password`,
      { email }
    );
  }

  resetPassword(request: ResetPasswordRequest): Observable<MessageResource> {
    return this.http.post<MessageResource>(
      `${this.url}/reset-password`,
      request
    );
  }
}
