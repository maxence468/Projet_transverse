import { Component, inject, signal } from '@angular/core';
import { NgForm, FormsModule } from '@angular/forms';
import { Auth } from '../services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginComponent {
  auth = inject(Auth)
  labelUser = signal('')
  token = null;
  router = inject(Router)

  onSubmit(form: NgForm) {
    if (form.valid) {
      this.auth.login(
        form.value.email,
        form.value.motDePasse
      ).subscribe({
        next: (data) => {
          localStorage.setItem('jeton', data.jeton);
          localStorage.setItem('user', JSON.stringify(data.utilisateur))
          this.labelUser.set("Connexion réussie !!!!!")
          this.router.navigate(['/signalements'])
        },
        error: (err) => {
          this.labelUser.set(err.error.message)
        }
      })
    }
  }
}