import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'app-icons',
    standalone: true,
    imports: [],
    templateUrl: './icons.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './icons.component.scss'
})
export class IconsComponent {
 icon = input.required()
}
