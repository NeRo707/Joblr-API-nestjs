import { IsOptional, IsString } from 'class-validator';

export class ApplyDto {
  @IsString()
  @IsOptional()
  coverNote?: string;
}
