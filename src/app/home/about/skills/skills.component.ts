import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { MatRippleModule } from '@angular/material/core';

import { IconsCardComponent } from './icons-card/icons-card.component';
import { Tilt3dDirective } from '../../directives/tilt-3d.directive';
import { SKILL_CATEGORIES, SkillCategory } from '../../shared/static';

export { type SkillCategory };

@Component({
  selector: 'app-skills',
  standalone: true,
  imports: [IconsCardComponent, MatRippleModule, Tilt3dDirective],
  templateUrl: './skills.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./skills.component.scss']
})
export class SkillsComponent {
  readonly skillCategories: Array<SkillCategory> = SKILL_CATEGORIES;
  readonly activeFilter = signal<string>('All');

  readonly filteredCategories = computed(() => {
    const selected = this.activeFilter();
    if (selected === 'All') {
      return this.skillCategories;
    }
    return this.skillCategories.filter((cat) => cat.title === selected);
  });

  readonly totalSkillsCount = this.skillCategories.reduce((sum, c) => sum + c.icons.length, 0);

  setFilter(title: string): void {
    this.activeFilter.set(title);
  }

  getSpanClass(title: string): string {
    if (this.activeFilter() !== 'All') {
      return 'span-12';
    }
    switch (title) {
      case 'AI & Machine Learning':
        return 'span-4';
      case 'AI Agents & Frameworks':
        return 'span-8';
      case 'Frontend Mastery':
        return 'span-7';
      case 'Backend & APIs':
        return 'span-5';
      case 'Database & Cloud':
        return 'span-7';
      case 'Tools & Ecosystem':
        return 'span-5';
      default:
        return 'span-6';
    }
  }
}
