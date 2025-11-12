import { IsEmail, IsEnum, IsOptional, IsString, IsBoolean, MinLength } from 'class-validator';

export class UpdateUsuarioDto {
  @IsString()
  @IsOptional()
  nome?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MinLength(6)
  @IsOptional()
  senha?: string;

  @IsEnum(['ADMIN', 'GESTOR', 'OPERADOR'])
  @IsOptional()
  role?: 'ADMIN' | 'GESTOR' | 'OPERADOR';

  @IsBoolean()
  @IsOptional()
  ativo?: boolean;
}
