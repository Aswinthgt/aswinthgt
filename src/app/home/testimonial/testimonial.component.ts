import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Tilt3dDirective } from '../directives/tilt-3d.directive';

@Component({
  selector: 'app-testimonial',
  standalone: true,
  imports: [MatIconModule, Tilt3dDirective],
  templateUrl: './testimonial.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './testimonial.component.scss'
})
export class TestimonialComponent {
  testimonial = {
    appreciation: "Within the realm of technology, Aswinth shines as a developer extraordinaire, consistently delivering innovative solutions. Their expertise and dedication set a high standard, inspiring peers in the community.",
    by: 'Suji Kumar',
    byPosition: 'Associate Architect, _G10X'
  }

}
