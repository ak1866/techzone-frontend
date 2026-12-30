
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order-success.html',
  styleUrl: './order-success.scss'
})
export class OrderSuccess implements OnInit {

  order: any = null;

  ngOnInit(): void {
    const savedOrder = localStorage.getItem('techzone-order');

    if (savedOrder) {
      this.order = JSON.parse(savedOrder);
    }
  }
}
