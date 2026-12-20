import { Component, ElementRef, HostListener, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Notificaciones } from '../notificaciones/notificaciones';

@Component({
  selector: 'app-header',
  imports: [RouterLink, Notificaciones],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  private router = inject(Router);
  private elemento: ElementRef<HTMLElement> = inject(ElementRef);

  showProfileMenu = false;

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

  @HostListener('document:click', ['$event'])
  closeProfileMenuOnOutsideClick(event: MouseEvent): void {
    if (
      this.showProfileMenu &&
      event.target instanceof Node
    ) {
      const profileMenu = this.elemento.nativeElement.querySelector('.profile-menu');

      if (!profileMenu?.contains(event.target)) {
        this.closeProfileMenu();
      }
    }
  }

  comingSoon(): void {
    this.router.navigate(['/coming-soon']);
  }
}
