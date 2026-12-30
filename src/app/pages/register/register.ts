import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class Register {

  customer = {
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  };

  showPassword = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  register(): void {
    if (
      !this.customer.fullName ||
      !this.customer.email ||
      !this.customer.phone ||
      !this.customer.password ||
      !this.customer.confirmPassword
    ) {
      alert('Please fill all fields!');
      return;
    }

    if (this.customer.password.length < 6) {
      alert('Password must contain at least 6 characters!');
      return;
    }

    if (this.customer.password !== this.customer.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    const payload = {
      fullName: this.customer.fullName,
      email: this.customer.email,
      phone: this.customer.phone,
      password: this.customer.password
    };

    this.authService.register(payload).subscribe({
      next: () => {
        alert('Registration successful! Please login.');
        this.router.navigate(['/login']);
      },
      error: (err: any) => {
        alert(err.error?.message || 'Registration failed!');
      }
    });
  }
}
