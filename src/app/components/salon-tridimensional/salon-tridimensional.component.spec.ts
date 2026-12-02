import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalonTridimensionalComponent } from './salon-tridimensional.component';

describe('SalonTridimensionalComponent', () => {
  let component: SalonTridimensionalComponent;
  let fixture: ComponentFixture<SalonTridimensionalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalonTridimensionalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SalonTridimensionalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
