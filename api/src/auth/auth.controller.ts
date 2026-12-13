import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { ComLogin, Publico, UsuarioAtual, type Usuario } from './auth.guard.js';
import { AuthService } from './auth.service.js';

const senha = z.string().min(1).max(200);
const adminSchema = z.object({ email: z.string().min(1).max(200), senha });
const voluntarioSchema = z.object({
  contato: z.string().min(1).max(40),
  senha,
});

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publico()
  @Post('admin')
  @HttpCode(200)
  entrarAdmin(
    @Body({ schema: adminSchema }) dados: z.infer<typeof adminSchema>,
  ) {
    return this.auth.entrarAdmin(dados.email, dados.senha);
  }

  @Publico()
  @Post('voluntario')
  @HttpCode(200)
  entrarVoluntario(
    @Body({ schema: voluntarioSchema }) dados: z.infer<typeof voluntarioSchema>,
  ) {
    return this.auth.entrarVoluntario(dados.contato, dados.senha);
  }

  @ComLogin()
  @Get('eu')
  eu(@UsuarioAtual() { papel, id, nome }: Usuario) {
    return { papel, id, nome };
  }

  @ComLogin()
  @Post('sair')
  @HttpCode(204)
  sair(@UsuarioAtual() { token }: Usuario) {
    return this.auth.sair(token);
  }
}
