import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Papel } from './auth.entity.js';
import { AuthService } from './auth.service.js';

export type Usuario = { papel: Papel; id: number; nome: string; token: string };
type ComUsuario = Request & { usuario?: Usuario };

const PAPEL = 'papel';
/** Rota sem login. */
export const Publico = () => SetMetadata(PAPEL, 'publico');
/** Rota do app do voluntário. Sem decorator, a rota é só da Defesa Civil. */
export const SoVoluntario = () => SetMetadata(PAPEL, 'voluntario');
/** Qualquer pessoa com login. */
export const ComLogin = () => SetMetadata(PAPEL, 'qualquer');

export const UsuarioAtual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<ComUsuario>().usuario,
);

/** Fechado por padrão: rota nova sem decorator exige login da Defesa Civil. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const exigido =
      this.reflector.getAllAndOverride<string | undefined>(PAPEL, [
        ctx.getHandler(),
        ctx.getClass(),
      ]) ?? 'admin';
    if (exigido === 'publico') return true;

    const req = ctx.switchToHttp().getRequest<ComUsuario>();
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    const usuario =
      tipo === 'Bearer' && token ? await this.auth.validar(token) : null;
    if (!usuario) throw new UnauthorizedException('Entre na sua conta');
    if (exigido !== 'qualquer' && usuario.papel !== exigido)
      throw new ForbiddenException('Sua conta não tem acesso a esta área');
    req.usuario = usuario;
    return true;
  }
}
