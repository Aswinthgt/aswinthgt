import { Component, ChangeDetectionStrategy } from '@angular/core';

import { SkillsComponent } from '@about/skills/skills.component';
import { Tilt3dDirective } from '../directives/tilt-3d.directive';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [SkillsComponent, Tilt3dDirective],
  templateUrl: './about.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./about.component.scss'],
})
export class AboutComponent {
  getDifferenceInYearsAndMonths(startDate = new Date('2022-10-03'), endDate = new Date()) {
    if (startDate > endDate) {
      [startDate, endDate] = [endDate, startDate];
    }

    let years = endDate.getFullYear() - startDate.getFullYear();
    let months = endDate.getMonth() - startDate.getMonth();

    if (months < 0) {
      years--;
      months += 12;
    }
    const month = months ? `.${months}` : '';
    return `${years}${month}`.trim();
  }
}
