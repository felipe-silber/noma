"""
Hooks chamados depois de um `return` de guarda.

    npm run check:hooks

É a Regra dos Hooks: a ordem e a quantidade têm que ser as mesmas em todo
render. Um componente que retorna cedo enquanto carrega monta N hooks; quando
os dados chegam e ele passa do guarda, monta N+2 — e o React derruba a tela
com "Rendered more hooks than during the previous render".

Pega o caso real que quebrou app/collection/[id].tsx: dois hooks abaixo dos
returns de "carregando" e "não encontrado". O erro não aparece no typecheck
nem no bundle, e só acontece depois que a requisição responde — por isso vale
um script.

Heurística, não análise de AST: procura o primeiro `return` dentro de um `if`
de guarda no corpo da função e sinaliza qualquer hook depois dele. Não
substitui o eslint-plugin-react-hooks; cobre esta forma específica.
"""
import re, pathlib, sys

# Hook chamado no corpo da função (indentação de 2).
HOOK = re.compile(r'^\s{2}(?:const\s+[^=]*=\s*)?(?:React\.)?use[A-Z]\w*\s*[(<]')
# `if (...) {` de guarda, no corpo da função.
GUARD = re.compile(r'^\s{2}if\s*\(')
# `return` dentro desse guarda — indentação de 4.
GUARD_RETURN = re.compile(r'^\s{4}return[\s(;]')
FNSTART = re.compile(
    r'^(?:export\s+)?(?:default\s+)?function\s'
    r'|^const\s+\w+\s*=\s*(?:React\.)?(?:forwardRef|memo)?\(?\s*(?:function|\()'
)

hits = []
for p in sorted(list(pathlib.Path('app').rglob('*.tsx')) + list(pathlib.Path('src').rglob('*.tsx'))):
    lines = p.read_text().split('\n')
    in_guard = False
    early = None
    for i, l in enumerate(lines):
        if FNSTART.match(l):
            in_guard, early = False, None
            continue
        if GUARD.match(l):
            in_guard = True
        elif in_guard and GUARD_RETURN.match(l):
            if early is None:
                early = i
            in_guard = False
        elif l.startswith('  }'):
            in_guard = False
        if early is not None and HOOK.match(l) and i > early:
            hits.append((str(p), early + 1, i + 1, l.strip()[:64]))
            break

print(f'{len(hits)} ocorrência(s)')
for f, r, h, s in hits:
    print(f'  {f}: return de guarda linha {r} -> hook linha {h}\n      {s}')
sys.exit(1 if hits else 0)
import re, pathlib, sys

# Hook chamado no corpo da função (indentação de 2).
HOOK = re.compile(r'^\s{2}(?:const\s+[^=]*=\s*)?(?:React\.)?use[A-Z]\w*\s*[(<]')
# `if (...) {` de guarda, no corpo da função.
GUARD = re.compile(r'^\s{2}if\s*\(')
# `return` dentro desse guarda — indentação de 4.
GUARD_RETURN = re.compile(r'^\s{4}return[\s(;]')
FNSTART = re.compile(
    r'^(?:export\s+)?(?:default\s+)?function\s'
    r'|^const\s+\w+\s*=\s*(?:React\.)?(?:forwardRef|memo)?\(?\s*(?:function|\()'
)

hits = []
for p in sorted(list(pathlib.Path('app').rglob('*.tsx')) + list(pathlib.Path('src').rglob('*.tsx'))):
    lines = p.read_text().split('\n')
    in_guard = False
    early = None
    for i, l in enumerate(lines):
        if FNSTART.match(l):
            in_guard, early = False, None
            continue
        if GUARD.match(l):
            in_guard = True
        elif in_guard and GUARD_RETURN.match(l):
            if early is None:
                early = i
            in_guard = False
        elif l.startswith('  }'):
            in_guard = False
        if early is not None and HOOK.match(l) and i > early:
            hits.append((str(p), early + 1, i + 1, l.strip()[:64]))
            break

print(f'{len(hits)} ocorrência(s)')
for f, r, h, s in hits:
    print(f'  {f}: return de guarda linha {r} -> hook linha {h}\n      {s}')
sys.exit(1 if hits else 0)
