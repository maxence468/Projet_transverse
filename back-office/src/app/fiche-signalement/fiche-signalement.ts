import { Component, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Api } from '../services/api';

@Component({
  selector: 'app-fiche-signalement',
  imports: [FormsModule],
  templateUrl: './fiche-signalement.html',
  styleUrl: './fiche-signalement.css',
})
export class FicheSignalement {
  signalement = signal<any>(null);
  router = inject(Router)
  id: string | null;
  labelAction = signal('')
  action = '';
  motif = '';
  doublonDe: number | null = null;
  utilisateur = JSON.parse(localStorage.getItem('user') || 'null');
  api = inject(Api)

  constructor(private route: ActivatedRoute) {
    this.id = route.snapshot.paramMap.get('id')
    this.chargerSignalement();
  }

  public chargerSignalement() {
    this.api.getSignalement(this.id).subscribe({
      next: (data) => {
        console.log(data)
        this.signalement.set(data)
      },
      error: (err) => {
        console.log(err)
      }
    })
  }

  public changerStatut(nouveauStatut: string, motif?: string, doublonDe?: number) {
    this.api.changerStatut(this.id, nouveauStatut, motif, doublonDe).subscribe({
      next: (data) => {
        this.labelAction.set('Statut modifié avec succès')
        this.action = '';
        this.doublonDe = null
        this.motif = '';
        this.chargerSignalement()

        console.log(data)
      },
      error: (err) => {
        this.labelAction.set(err.error.message)
        console.log(err)
      }
    })
  }

  public peutModifier() {
    const AgentSignalement = this.signalement().agent

    if (!AgentSignalement || AgentSignalement.id == this.utilisateur.id) {
      return true
    }
    return false
  }

  public toDate(str: string) {
    return new Date(str).toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric'
    }) // afficher la bonne date
  }
}
