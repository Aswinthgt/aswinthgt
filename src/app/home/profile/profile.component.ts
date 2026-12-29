import { Component, ViewChild, ElementRef, AfterViewInit, ChangeDetectionStrategy } from '@angular/core';
import { MatRippleModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';

import { ProfileHelperDirective } from './profile_helper/profile-helper.directive';
import { Tilt3dDirective } from '../directives/tilt-3d.directive';
import { IconsComponent } from '../../icons/icons.component';
import { SKILL_CATEGORIES } from '../shared/static';
import { IconCard } from '../../models/models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [MatRippleModule, MatIconModule, Tilt3dDirective, IconsComponent],
  templateUrl: './profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './profile.component.scss',
})
export class ProfileComponent extends ProfileHelperDirective implements AfterViewInit {
  @ViewChild('introVideo') introVideo!: ElementRef<HTMLVideoElement>;
  isPlaying = false;

  readonly allSkills: Array<IconCard> = SKILL_CATEGORIES.flatMap((cat) => cat.icons);
  readonly topSkillsRow: Array<IconCard> = this.allSkills.slice(0, Math.ceil(this.allSkills.length / 2));
  readonly bottomSkillsRow: Array<IconCard> = this.allSkills.slice(Math.ceil(this.allSkills.length / 2));

  ngAfterViewInit() {
    // Wait for the user to click "Play Intro" before playing
  }

  startExperience() {
    if (this.isPlaying) return;
    this.isPlaying = true;

    if (this.introVideo && this.introVideo.nativeElement) {
      const video = this.introVideo.nativeElement;
      video.muted = false;
      video.play().catch((e) => {
        console.warn('Video play failed:', e);
        this.isPlaying = false;
      });
    }
  }

  onVideoEnd() {
    this.isPlaying = false;
    if (this.introVideo && this.introVideo.nativeElement) {
      this.introVideo.nativeElement.currentTime = 0;
    }
  }
}
