import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CustomValidatorsService } from '../../../../validators/custom-validators.service';
import { ServiciosService } from '../../../services/servicios.service';

@Component({
  selector: 'app-registrocliente',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './registrocliente.html',
  styleUrls: ['./registrocliente.css'],
})
export class Registrocliente {
  @Output() registroCompleto = new EventEmitter<void>();
  @Output() cerrarRegistro = new EventEmitter<void>();
  @Output() notificacion = new EventEmitter<string>();

  correoValido = false;
  validandoCorreo = false;
  registrando = false;
  mostrarPassword = false;
  tokenVerificacion: string | null = null;
  mensajeNotificacion: string | null = null;
  fechaMaxima = new Date().toISOString().slice(0, 10);

  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private servicios: ServiciosService,
    private router: Router,
    private route: ActivatedRoute,
    private customValidators: CustomValidatorsService,
  ) {
    this.form = this.fb.group({
      nombre: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(20),
          this.customValidators.soloTexto(),
          this.customValidators.limpiarEspaciosValidator(),
        ],
      ],
      apellido: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(20),
          this.customValidators.soloTexto(),
          this.customValidators.limpiarEspaciosValidator(),
        ],
      ],
      fecha_nacimiento: [
        '',
        [Validators.required, this.customValidators.mayorDeEdad()],
      ],
      telefono: [
        '',
        [
          Validators.required,
          this.customValidators.telefonoValido(),
          this.customValidators.soloNumeros(),
        ],
        [this.customValidators.telefonoUnico()],
      ],
      correo: [
        '',
        [Validators.required, this.customValidators.correoValido()],
        [this.customValidators.correoUnico()],
      ],
      password: [
        '',
        [Validators.required, this.customValidators.passwordSegura()],
      ],
      ci: ['', [Validators.required]],
    });
  }

  ngOnInit() {
    this.tokenVerificacion = this.route.snapshot.paramMap.get('token');

    if (this.tokenVerificacion) {
      this.servicios.confirmarRegistro(this.tokenVerificacion).subscribe({
        next: (res: any) => {
          this.form.patchValue(res.datos);
          this.form.markAllAsTouched();
          this.correoValido = true;
          this.mostrarMensaje(
            'Correo verificado correctamente. Revise sus datos y haga clic en Crear Cuenta.',
          );
        },
        error: () => {
          this.correoValido = false;
          this.mostrarMensaje(
            'El enlace de verificación no es válido o expiró.',
          );
        },
      });
    }
  }

  controlInvalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }

  correoModificado() {
    this.correoValido = false;
  }

  verificarCorreo() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.form.pending || this.validandoCorreo) {
      return;
    }

    this.validandoCorreo = true;
    this.servicios.validarCorreo(this.form.get('correo')?.value).subscribe({
      next: () => {
        this.servicios.enviarVerificacion(this.form.getRawValue()).subscribe({
          next: () => {
            this.mostrarMensaje(
              'Validación correcta. Se envió un correo de verificación. Revise su bandeja de entrada.',
            );
            this.validandoCorreo = false;
          },
          error: (err) => {
            this.mostrarMensaje(
              err.error?.error ||
                'No se pudo enviar el correo de verificación.',
            );
            this.validandoCorreo = false;
          },
        });
      },
      error: (err) => {
        this.mostrarMensaje(err.error?.error || 'Error al validar el correo.');
        this.validandoCorreo = false;
      },
    });
  }

  registrar() {
    this.form.markAllAsTouched();
    if (
      this.form.invalid ||
      this.form.pending ||
      !this.correoValido ||
      this.registrando
    ) {
      return;
    }

    this.registrando = true;
    this.servicios.registrarCliente(this.form.getRawValue()).subscribe({
      next: () => {
        this.registrando = false;
        this.mostrarMensaje('Registro exitoso. Ahora puede iniciar sesión.');
        this.registroCompleto.emit();
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.registrando = false;
        this.mostrarMensaje(err.error?.error || 'Error al registrar.');
      },
    });
  }

  ocultarRegistro() {
    this.cerrarRegistro.emit();
  }

  private mostrarMensaje(mensaje: string) {
    this.mensajeNotificacion = mensaje;
    this.notificacion.emit(mensaje);
    setTimeout(() => (this.mensajeNotificacion = null), 4000);
  }

  onNotificacion(msg: string) {
    this.mensajeNotificacion = msg;
    setTimeout(() => (this.mensajeNotificacion = null), 4000);
  }
}
