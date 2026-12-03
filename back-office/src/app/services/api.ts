import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

//structure de la reponse d'une connexion
interface ConnexionReponse {
  jeton: string,
  utilisateur: {
    id: number;
    prenom: string;
    nom: string;
    role: string;
    service: string
  }
}

@Injectable({
  providedIn: 'root',
})
export class Api {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api';

  public getReferentiel() {
    return this.http.get<any>(this.url + '/referentiel');
  }

  public getSignalements(params: HttpParams) {
    return this.http.get<any>(this.url + '/signalements',
      { params }
    )
  }

  public getSignalement(id: string | null) {
    return this.http.get(this.url + '/signalements/' + id)
  }

  public changerStatut(id: string | null, nouveauStatut: string, motif?: string, doublonDe?: number) {
    return this.http.patch(
      'http://localhost:3000/api/signalements/' + id + '/statut',
      {
        statut: nouveauStatut,
        motif: motif,
        doublonDe: doublonDe
      }
    )
  }

  public connexion(mail: string, password: string) {
    return this.http.post<ConnexionReponse>(this.url + '/connexion',
      {
        "email": mail,
        "motDePasse": password
      }
    )
  }
}
