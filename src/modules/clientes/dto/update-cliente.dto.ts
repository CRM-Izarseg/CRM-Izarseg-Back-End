import { IsEnum, IsString, IsOptional, IsDateString } from 'class-validator';

export class UpdateClienteDto {
  @IsOptional()
  @IsEnum(['PF', 'PJ'])
  tipo?: 'PF' | 'PJ';

  @IsOptional()
  @IsString()
  nomeCompleto?: string;

  @IsOptional()
  @IsString()
  razaoSocial?: string;

  @IsOptional()
  @IsString()
  documento?: string;

  @IsOptional()
  @IsDateString()
  dataNascimento?: string;

  @IsOptional()
  @IsString()
  observacoes?: string;
}
