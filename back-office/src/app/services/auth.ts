import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Api } from './api';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  api = inject(Api)
  router = inject(Router)

  login(mail: string, password: string) {
    return this.api.connexion(mail, password);
  }

  public deconnexion() {
    localStorage.removeItem('jeton');
    localStorage.removeItem('user')
    this.router.navigate(['/login'])
  }

}
