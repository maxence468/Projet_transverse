import { Routes } from '@angular/router';
import { LoginComponent } from './login/login';
import { authGuard } from './guards/auth-guard';
import { Signalements } from './signalements/signalements';
import { guestGuard } from './guards/guest-guard';
import { FicheSignalement } from './fiche-signalement/fiche-signalement';

export const routes: Routes = [
    { path: 'signalement/:id', component: FicheSignalement, canActivate: [authGuard] },
    { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
    { path: 'signalements', component: Signalements, canActivate: [authGuard] }
];
