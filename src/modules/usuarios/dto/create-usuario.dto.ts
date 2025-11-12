import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  nome: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(6)
  senha: string;

  @IsEnum(['ADMIN', 'GESTOR', 'OPERADOR'])
  role: 'ADMIN' | 'GESTOR' | 'OPERADOR';
}
