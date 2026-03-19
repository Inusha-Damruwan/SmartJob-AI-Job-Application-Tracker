import { Component, OnDestroy, OnInit, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss']
})
export class MainLayoutComponent implements OnInit, OnDestroy {
  @ViewChild('mainContent') mainContent?: ElementRef<HTMLElement>;

  private readonly router = inject(Router);
  private navigationSub?: Subscription;

  ngOnInit(): void {
    this.navigationSub = this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

        if (this.mainContent?.nativeElement) {
          this.mainContent.nativeElement.scrollTo({
            top: 0,
            left: 0,
            behavior: 'auto'
          });
        }
      });
  }

  ngOnDestroy(): void {
    this.navigationSub?.unsubscribe();
  }
}