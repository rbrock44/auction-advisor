import {Component, Inject, ChangeDetectionStrategy} from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {AlertService} from '../../service/alert.service';
import {SettingsService} from '../../service/settings.service';
import {Donation} from '../../model/donation.model';
import {Edit} from '../../abstract/edit';
import {clearFormGroup} from '../../constants/constants';
import { MatFormField, MatLabel, MatError } from '@angular/material/form-field';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatInput } from '@angular/material/input';

export interface EditDonationDialogData {
  donation: Donation;
}

@Component({
    selector: 'app-edit-donation',
    templateUrl: './edit-donation.component.html',
    styleUrls: ['./edit-donation.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatFormField, MatLabel, MatSelect, FormsModule, ReactiveFormsModule, MatOption, MatError, MatInput]
})
export class EditDonationComponent extends Edit {
  donation: Donation = new Donation();
  productControl: UntypedFormControl = new UntypedFormControl('', [Validators.required]);
  donatedByControl: UntypedFormControl = new UntypedFormControl('', [Validators.required]);
  creditToControl: UntypedFormControl = new UntypedFormControl('', [Validators.required]);
  minAmountControl: UntypedFormControl = new UntypedFormControl('', [Validators.required, Validators.pattern('^(0|[1-9][0-9]*)$')]);
  estimatedValueControl: UntypedFormControl = new UntypedFormControl('', [Validators.required, Validators.pattern('^(0|[1-9][0-9]*)$')]);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: EditDonationDialogData,
    public dialogRef: MatDialogRef<EditDonationComponent>,
    public settingsService: SettingsService,
    private alertService: AlertService,
  ) {
    super(dialogRef);
    if (data) {
      // The table passes a display row, which SettingsService.edit() would ignore.
      this.donation = new Donation({
        id: data.donation.id,
        productId: data.donation.productId,
        donatedBy: data.donation.donatedBy,
        estimatedValue: data.donation.estimatedValue,
        creditTo: data.donation.creditTo,
        minSellAmount: data.donation.minSellAmount
      });
    }

    this.productControl.setValue(this.donation.productId);
    this.donatedByControl.setValue(this.donation.donatedBy);
    this.creditToControl.setValue(this.donation.creditTo);
    this.minAmountControl.setValue(this.donation.minSellAmount);
    this.estimatedValueControl.setValue(this.donation.estimatedValue);

    this.formGroup = new UntypedFormGroup({
      donatedBy: this.donatedByControl,
      productId: this.productControl,
      estimatedValue: this.estimatedValueControl,
      minSellAmount: this.minAmountControl,
      creditTo: this.creditToControl
    });
  }

  donatedBySelected(): void {
    this.creditToControl.setValue(this.donatedByControl.value);
    this.creditToControl.updateValueAndValidity();
  }

  edit(): void {
    this.donation.creditTo = this.creditToControl.value;
    this.donation.productId = this.productControl.value;
    this.donation.estimatedValue = this.estimatedValueControl.value;
    this.donation.minSellAmount = this.minAmountControl.value;
    this.donation.donatedBy = this.donatedByControl.value;

    this.settingsService.edit(this.donation);
    this.clearFormControl();
    this.alertService.success('Donation edited successfully');
    this.cancel(true);
  }

  clearFormControl(): void {
    clearFormGroup(this.formGroup);
  }
}
