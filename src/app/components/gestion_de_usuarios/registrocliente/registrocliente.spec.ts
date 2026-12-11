import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ServiciosService } from '../../../services/servicios.service';

import { Registrocliente } from './registrocliente';

describe('Registrocliente', () => {
  let component: Registrocliente;
  let fixture: ComponentFixture<Registrocliente>;
  let serviciosMock: jasmine.SpyObj<ServiciosService>;
  let routeParamGet: jasmine.Spy;

  beforeEach(async () => {
    serviciosMock = jasmine.createSpyObj<ServiciosService>(
      'ServiciosService',
      [
        'getUsuarios',
        'registrarCliente',
        'validarCorreo',
        'enviarVerificacion',
        'confirmarRegistro',
      ],
    );
    serviciosMock.getUsuarios.and.returnValue(of([]));
    serviciosMock.registrarCliente.and.returnValue(of({}));
    serviciosMock.validarCorreo.and.returnValue(of({}));
    serviciosMock.enviarVerificacion.and.returnValue(of({}));
    serviciosMock.confirmarRegistro.and.returnValue(of({ datos: {} }));
    routeParamGet = jasmine.createSpy().and.returnValue(null);

    await TestBed.configureTestingModule({
      imports: [Registrocliente],
      providers: [
        { provide: ServiciosService, useValue: serviciosMock },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: routeParamGet } } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Registrocliente);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not register until all fields are valid and the email is verified', async () => {
    component.form.setValue({
      nombre: 'Ana Maria',
      apellido: 'Perez Lopez',
      fecha_nacimiento: '1990-01-01',
      telefono: '71234567',
      correo: 'ana@gmail.com',
      password: 'Aa123456789!',
      ci: 'CI-13245698',
    });
    await fixture.whenStable();

    expect(component.form.valid).toBeTrue();

    component.registrar();
    expect(serviciosMock.registrarCliente).not.toHaveBeenCalled();

    component.correoValido = true;
    component.registrar();

    expect(serviciosMock.registrarCliente).toHaveBeenCalledWith(
      component.form.getRawValue(),
    );
  });

  it('shows the invalid birth date returned by the verification link', async () => {
    routeParamGet.and.returnValue('verification-token');
    serviciosMock.confirmarRegistro.and.returnValue(
      of({
        datos: {
          nombre: 'Ana',
          apellido: 'Perez',
          fecha_nacimiento: '19999-01-01',
          telefono: '71234567',
          correo: 'ana@gmail.com',
          password: 'Aa123456789!',
          ci: '1234567',
        },
      }),
    );

    component.ngOnInit();
    await fixture.whenStable();

    const fecha = component.form.get('fecha_nacimiento');
    expect(fecha?.touched).toBeTrue();
    expect(fecha?.hasError('underage')).toBeTrue();

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Ingresa una fecha válida y debes tener al menos 18 años.',
    );
    component.registrar();
    expect(serviciosMock.registrarCliente).not.toHaveBeenCalled();
  });
});
