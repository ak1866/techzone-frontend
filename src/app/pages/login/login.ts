// 2. src/app/pages/login/login.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { CartService } from '../../core/services/cart';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  email = '';
  password = '';
  showPassword = false;

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    private router: Router
  ) {}

  login(): void {
    if (!this.email || !this.password) {
      alert('Please enter email and password');
      return;
    }

    this.authService.login(this.email, this.password).subscribe({
      next: (user) => {
        this.cartService.loadCartFromBackend();
        alert(`Welcome back, ${user.fullName}!`);
        if (user.role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/']);
        }
      },
      error: (err: any) => {
        alert(err.error?.message || 'Invalid email or password!');
      }
    });
  }
}
