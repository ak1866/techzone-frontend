// 1. src/app/shared/header/header.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {

  constructor(
    public cartService: CartService,
    public authService: AuthService,
    private router: Router
  ) {}

  searchProducts(searchText: string) {
    const search = searchText.trim();

    if (!search) {
      return;
    }

    this.router.navigate(['/products'], {
      queryParams: {
        category: 'All',
        search: search
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.cartService.cartItems = [];
    this.router.navigate(['/login']);
  }
}
