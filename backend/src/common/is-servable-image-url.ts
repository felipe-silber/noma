import { registerDecorator, ValidationOptions } from 'class-validator';

/**
 * Aceita só URL de imagem que sirva para outra pessoa — e string vazia.
 *
 * Existe por causa de um defeito real: o app gravava o caminho que o seletor
 * de fotos devolve (`file:///var/mobile/Containers/.../foto.jpg`) como se
 * fosse a URL da imagem. Funciona na tela de quem escolheu e em mais lugar
 * nenhum: some para outro usuário e some na reinstalação. Ficou assim por
 * meses sem ninguém notar, porque do lado de quem publicou a foto aparecia.
 *
 * Agora o app envia para o Firebase Storage e manda a URL pública. Esta
 * validação é o que impede a volta do defeito: um `file://` passa a ser 400
 * na borda, não um registro silenciosamente inútil no banco.
 *
 * String vazia continua válida porque é o sinal de "remova a imagem".
 */
export function IsServableImageUrl(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isServableImageUrl',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown) {
          if (value === '' || value === undefined || value === null) return true;
          if (typeof value !== 'string') return false;
          return /^https:\/\/[^\s]+$/i.test(value);
        },
        defaultMessage() {
          return (
            `${propertyName} precisa ser uma URL https. Caminho local de arquivo ` +
            '(file://) não serve: a imagem precisa ser enviada ao Storage antes.'
          );
        },
      },
    });
  };
}
