import { Component, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CartService } from '../../core/services/cart';
import { environment } from '../../../environments/environment';

declare var Razorpay: any;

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
  upiId = '';
  upiError = '';
  showErrors = false;
  isProcessing = false;
  isUpiPaid = false;
  verifiedPaymentId: string | null = null;

  constructor(
    public cartService: CartService,
    private router: Router,
    private http: HttpClient,
    private ngZone: NgZone
  ) {}

  get subtotal(): number {
    return this.cartService.getCartItems().reduce(
      (total, item) => total + item.product.price * item.quantity,
      0
    );
  }

  get isEmailValid(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.customer.email.trim());
  }

  get isPhoneValid(): boolean {
    return /^[0-9]{10}$/.test(this.customer.phone.trim());
  }

  get isPincodeValid(): boolean {
    return /^[0-9]{6}$/.test(this.customer.pincode.trim());
  }

  get isDeliveryValid(): boolean {
    return (
      this.cartService.getCartItems().length > 0 &&
      !!this.customer.fullName.trim() &&
      this.isEmailValid &&
      this.isPhoneValid &&
      !!this.customer.address.trim() &&
      !!this.customer.city.trim() &&
      !!this.customer.state.trim() &&
      this.isPincodeValid
    );
  }

  get canPlaceOrder(): boolean {
    if (!this.isDeliveryValid || this.isProcessing) {
      return false;
    }
    if (this.paymentMethod === 'UPI') {
      return this.isUpiPaid;
    }
    return true;
  }

  private ensureRazorpayLoaded(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof Razorpay !== 'undefined') {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      const host = ['checkout', 'razorpay', 'com'].join('.');
      const path = ['/v1', 'checkout.js'].join('/');
      script.src = 'https://' + host + path;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  private highlightInvalidDelivery(): boolean {
    if (this.cartService.getCartItems().length === 0) {
      alert('Your cart is empty!');
      this.router.navigate(['/products']);
      return false;
    }
    if (!this.isDeliveryValid) {
      this.showErrors = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
    return true;
  }

  async placeOrder(): Promise<void> {
    if (!this.highlightInvalidDelivery()) return;

    if (this.paymentMethod === 'UPI' && !this.isUpiPaid) {
      this.upiError = 'Please complete your UPI payment above before placing the order.';
      return;
    }

    if (this.paymentMethod === 'COD') {
      this.saveOrderAndRedirect();
      return;
    }

    if (this.paymentMethod === 'UPI' && this.isUpiPaid) {
      this.saveOrderAndRedirect(this.verifiedPaymentId || undefined);
      return;
    }

    if (this.paymentMethod === 'CARD') {
      await this.startRazorpayCheckout(this.subtotal);
    }
  }

  async payWithUpiId(): Promise<void> {
    this.upiError = '';
    if (!this.highlightInvalidDelivery()) return;

    if (!this.upiId || !this.upiId.includes('@')) {
      this.upiError = 'Enter a valid UPI ID (e.g., yourname@axl or name@okicici).';
      return;
    }

    await this.startRazorpayCheckout(this.subtotal, this.upiId.trim());
  }

  private async startRazorpayCheckout(amount: number, vpa?: string): Promise<void> {
    this.isProcessing = true;

    const loaded = await this.ensureRazorpayLoaded();
    if (!loaded) {
      this.isProcessing = false;
      alert('Could not load Razorpay SDK. Check your internet connection.');
      return;
    }

    this.http.post<any>(`${environment.apiUrl}/payment/create-order`, {
      amount: amount
    }).subscribe({
      next: (orderData) => {
        const options: any = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'Techzone',
          description: 'Order #' + orderData.orderId.slice(-6).toUpperCase(),
          order_id: orderData.orderId,
          prefill: {
            name: this.customer.fullName,
            email: this.customer.email,
            contact: this.customer.phone,
            method: vpa ? 'upi' : undefined,
            vpa: vpa || undefined
          },
          modal: {
            ondismiss: () => {
              this.ngZone.run(() => {
                this.isProcessing = false;
              });
            }
          },
          handler: (paymentResponse: any) => {
            this.http.post<any>(`${environment.apiUrl}/payment/verify`, paymentResponse)
              .subscribe({
                next: (verifyRes) => {
                  this.ngZone.run(() => {
                    this.isProcessing = false;
                    if (verifyRes.status === 'success') {
                      if (vpa) {
                        this.isUpiPaid = true;
                        this.verifiedPaymentId = verifyRes.paymentId;
                      } else {
                        this.saveOrderAndRedirect(verifyRes.paymentId);
                      }
                    } else {
                      alert('Payment verification failed!');
                    }
                  });
                },
                error: () => {
                  this.ngZone.run(() => {
                    this.isProcessing = false;
                    alert('Payment verification failed!');
                  });
                }
              });
          },
          theme: {
            color: '#0F172A',
            backdrop_color: 'rgba(15, 23, 42, 0.75)'
          }
        };

        const rzp = new Razorpay(options);
        rzp.open();
      },
      error: (err) => {
        console.error('Failed to create Razorpay order:', err);
        this.isProcessing = false;
        alert('Could not initiate payment. Please check if backend is running.');
      }
    });
  }

  private saveOrderAndRedirect(paymentId?: string): void {
    const order = {
      customer: this.customer,
      products: this.cartService.getCartItems(),
      total: this.subtotal,
      paymentMethod: this.paymentMethod,
      paymentId: paymentId || null,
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
        alert('Payment succeeded, but saving order failed. Payment ID: ' + paymentId);
      }
    });
  }
}
