import { HttpParams } from '@angular/common/http';
import { Component } from '@angular/core';
import { inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../services/api';
@Component({
  selector: 'app-signalements',
  imports: [FormsModule],
  templateUrl: './signalements.html',
  styleUrl: './signalements.css',
})
export class Signalements {
  signalements = signal<any[]>([])
  referentiels = signal<any>(null)
  categorieSelectionnee = '';
  statutsSelectionnee = '';
  pageActuelle = signal(1);
  nombreDePage = signal(1)
  labelPage = computed(() =>
    'Page ' + this.pageActuelle() + ' / ' + this.nombreDePage()
  );
  api = inject(Api)

  ngOnInit() {
    this.chargerListe()

    this.api.getReferentiel().subscribe({
      next: (data) => {
        this.referentiels.set(data)
      },
      error: (err) => {
        console.log(err)
      }
    })
  }

  public chargerListe(incrementePage: number = 0) {
    let params = new HttpParams();
    if (this.categorieSelectionnee) {
      params = params.set('categorie', this.categorieSelectionnee)
    }
    if (this.statutsSelectionnee) {
      params = params.set('statut', this.statutsSelectionnee);
    }
    //une page suivante existe
    if (this.pageActuelle() < this.nombreDePage() && incrementePage > 0) {
      this.pageActuelle.update(page => page + 1)
    }
    //une page precedente existe
    if (this.pageActuelle() > 1 && incrementePage < 0) {
      this.pageActuelle.update(page => page - 1)
    }
    params = params.set('page', this.pageActuelle())
    this.api.getSignalements(params).subscribe({
      next: (data) => {
        console.log(data)
        this.signalements.set(data.donnees)
        this.nombreDePage.set(data.pagination.pages);
      },
      error: (err) => {
        console.log(err)
      }
    })
  }

  public tempsRestant(echeance: string) {
    const difference = new Date(echeance).getTime() - Date.now();
    const resultEnJour = (difference / (1000 * 60 * 60 * 24)).toFixed(1)
    if (parseFloat(resultEnJour) < 0) {
      return 0
    }
    else {
      return resultEnJour
    }
  }
}
