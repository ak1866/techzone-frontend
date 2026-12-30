import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../../core/services/cart';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss'
})
export class Checkout {

  customer = { 
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: ''
  };

  paymentMethod = 'COD';

  constructor(
    public cartService: CartService,
    private router: Router
  ) {}

  get subtotal(): number {
    return this.cartService.getCartItems().reduce(
      (total, item) => total + item.product.price * item.quantity,
      0
    );
  }

  placeOrder(): void {
    if (this.cartService.getCartItems().length === 0) {
      alert('Your cart is empty!');
      this.router.navigate(['/products']);
      return;
    }

    if (
      !this.customer.fullName ||
      !this.customer.email ||
      !this.customer.phone ||
      !this.customer.address ||
      !this.customer.city ||
      !this.customer.state ||
      !this.customer.pincode
    ) {
      alert('Please fill all delivery details!');
      return;
    }

    const order = {
      customer: this.customer,
      products: this.cartService.getCartItems(),
      total: this.subtotal,
      paymentMethod: this.paymentMethod,
      orderDate: new Date()
    };

    this.cartService.placeOrder(this.customer, this.paymentMethod).subscribe({
      next: (savedOrder: any) => {
        localStorage.setItem('techzone-order', JSON.stringify({
          ...order,
          id: savedOrder.id
        }));
        this.router.navigate(['/order-success']);
      },
      error: (err: any) => {
        console.error('Failed to place order:', err);
        alert('Could not place order. Check if Spring Boot is running.');
      }
    });
  }
}
