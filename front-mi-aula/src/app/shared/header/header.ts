import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/service/auth-service';
import { Subscription } from 'rxjs';
import { UsuarioService } from '../../services/usuario-service/usuario-service';
import { Notificaciones } from '../notificaciones/notificaciones';

@Component({
  selector: 'app-header',
  imports: [RouterLink, Notificaciones],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  private usuarioService = inject(UsuarioService);
  private router = inject(Router);

  showProfileMenu = false;

  constructor() {
    
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('jwt');
  }

  login(): void {
    this.router.navigate(['/login']);
  }

  logout(): void {
    localStorage.setItem('jwt', "");
    this.router.navigate(['/home']);
  }

  viewProfile(): void {
    this.router.navigate(['/perfil']);
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  closeProfileMenu(): void {
    this.showProfileMenu = false;
  }

  comingSoon(): void {
    this.router.navigate(['/coming-soon']);
  }
}
