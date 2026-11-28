import { Component, computed, signal } from '@angular/core';
import { Button } from '../../../shared/components/button/button';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { Select } from '../../../shared/components/select/select';
import { SelectOption } from '../../../shared/components/select-option/select-option';
import { Checkbox } from '../../../shared/components/checkbox/checkbox';
import { VariantSize, VariantStyle } from '../../../shared/models/variants.types';

@Component({
  imports: [Button, ButtonLink, Select, SelectOption, Checkbox],
  selector: 'app-demo',
  styleUrl: './demo.css',
  templateUrl: './demo.html',
})
export class Demo {
  protected disable = signal<boolean>(false);
  protected outline = signal<boolean>(false);
  protected size = signal<VariantSize>('medium');
  protected variant = signal<VariantStyle>('primary');

  protected checkboxValue = signal<boolean>(false);
  protected place = signal<string | undefined>(undefined);

  /** Background behind the previews: navy for surface (meant for dark backgrounds), a tint for outlines. */
  protected previewClasses = computed(() => {
    if (this.variant() === 'surface') {
      return 'bg-primary -ml-2 px-2';
    }
    return this.outline() ? 'bg-primary/25 -ml-2 px-2' : '';
  });
}
