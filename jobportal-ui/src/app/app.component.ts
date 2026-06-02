import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';

import { HeaderComponent } from './layout/public-layout/header/header.component';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, HeaderComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'jobportal-ui';
  showHeader = true;

  constructor(private router: Router, private themeService: ThemeService) {
    this.setHeaderVisibility(this.router.url);

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.setHeaderVisibility(event.urlAfterRedirects);
      });
  }

  private setHeaderVisibility(url: string): void {
    const path = url.split('?')[0];
    this.showHeader = !['/login', '/register'].includes(path);
  }
}
