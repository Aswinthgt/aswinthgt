import { AfterViewInit, Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { CommonService } from './home/shared/commonService/common.service';
import { SeoService } from './home/shared/seo-service/seo.service';
import { PortfolioSectionsComponent } from './portfolio-sections/portfolio-sections.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, PortfolioSectionsComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit, AfterViewInit {
  private readonly commonService = inject(CommonService);
  private readonly seoService = inject(SeoService);

  title = 'aswinthgt';

  ngOnInit(): void {
    this.seoService.updateSEO({});
  }

  ngAfterViewInit(): void {
    this.commonService.setTheme();
  }
}
