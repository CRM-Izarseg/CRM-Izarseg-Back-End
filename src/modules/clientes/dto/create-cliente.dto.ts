import {
  IsEnum,
  IsString,
  IsOptional,
  IsDateString,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class CreateContatoDto {
  @IsEnum(['EMAIL', 'CELULAR', 'WHATSAPP', 'TELEFONE_FIXO'])
  tipo: string;

  @IsString()
  valor: string;

  @IsOptional()
  principal?: boolean;

  @IsOptional()
  receberNotificacoes?: boolean;
}

class CreateEnderecoDto {
  @IsEnum(['RESIDENCIAL', 'COMERCIAL', 'OUTRO'])
  tipo: string;

  @IsOptional()
  @IsString()
  cep?: string;

  @IsString()
  logradouro: string;

  @IsOptional()
  @IsString()
  numero?: string;

  @IsOptional()
  @IsString()
  complemento?: string;

  @IsOptional()
  @IsString()
  bairro?: string;

  @IsString()
  cidade: string;

  @IsString()
  uf: string;
}

export class CreateClienteDto {
  @IsEnum(['PF', 'PJ'])
  tipo: 'PF' | 'PJ';

  @IsOptional()
  @IsString()
  nomeCompleto?: string;

  @IsOptional()
  @IsString()
  razaoSocial?: string;

  @IsString()
  documento: string;

  @IsOptional()
  @IsDateString()
  dataNascimento?: string;

  @IsOptional()
  @IsString()
  observacoes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateContatoDto)
  contatos?: CreateContatoDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateEnderecoDto)
  enderecos?: CreateEnderecoDto[];
}
