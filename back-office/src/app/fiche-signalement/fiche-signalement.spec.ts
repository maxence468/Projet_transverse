import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FicheSignalement } from './fiche-signalement';

describe('FicheSignalement', () => {
  let component: FicheSignalement;
  let fixture: ComponentFixture<FicheSignalement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FicheSignalement],
    }).compileComponents();

    fixture = TestBed.createComponent(FicheSignalement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
