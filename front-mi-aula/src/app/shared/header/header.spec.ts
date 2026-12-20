import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Header } from './header';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should close the profile menu on an outside click', () => {
    component.showProfileMenu = true;
    const outsideElement = document.createElement('main');
    document.body.appendChild(outsideElement);

    outsideElement.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(component.showProfileMenu).toBeFalse();
    outsideElement.remove();
  });
});
