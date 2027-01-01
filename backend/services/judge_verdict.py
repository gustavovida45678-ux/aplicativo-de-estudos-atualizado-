"""Veredito do Juiz Virtual, sem IA.

Tudo aqui sai da execucao real do codigo: o tipo do resultado, o que aconteceu
e como corrigir. A IA apenas complementa esse diagnostico (ver routes/judge.py).
"""
import ast
import re
from typing import Optional

ACCEPTED = "aceito"
COMPILE = "compilacao"
RUNTIME = "execucao"
TIMEOUT = "tempo"
NO_OUTPUT = "sem_saida"
FORMAT = "formato"
WRONG = "resposta_errada"

TITLES = {
    ACCEPTED: "Aceito",
    COMPILE: "O código não compila",
    RUNTIME: "O programa quebrou durante a execução",
    TIMEOUT: "O programa demorou demais",
    NO_OUTPUT: "O programa não mostrou nada",
    FORMAT: "Quase: só o formato da saída está errado",
    WRONG: "Resposta errada",
}


def normalize(out: str) -> str:
    """Ignora espacos no fim das linhas e linhas vazias no final."""
    lines = (out or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    while lines and lines[-1].strip() == "":
        lines.pop()
    return "\n".join(line.rstrip() for line in lines)


def _as_number(token: str) -> Optional[float]:
    try:
        return float(token.replace(",", "."))
    except ValueError:
        return None


def _same_except_format(actual: str, expected: str) -> bool:
    """True quando a diferenca e so espacos, maiusculas ou casas decimais."""
    a, e = actual.split(), expected.split()
    if "".join(a).lower() == "".join(e).lower():
        return True
    if len(a) != len(e):
        return False
    for x, y in zip(a, e):
        if x.lower() == y.lower():
            continue
        nx, ny = _as_number(x), _as_number(y)
        if nx is None or ny is None or abs(nx - ny) > 1e-9:
            return False
    return True


def classify_run(language: str, result: dict, expected: str) -> str:
    """Classifica a execucao de UM caso de teste."""
    run = result.get("run") or {}
    code = run.get("code") or 0
    stderr = run.get("stderr") or ""
    if code == 124 or "tempo limite" in stderr.lower():
        return TIMEOUT
    # Em C/C++ um `return 1` nao derruba o programa; sinais (>=128 ou <0) sim.
    if code < 0 or code >= 128 or (language == "python" and code != 0):
        return RUNTIME
    actual, wanted = normalize(run.get("stdout", "")), normalize(expected)
    if actual == wanted:
        return ACCEPTED
    if not actual:
        return NO_OUTPUT
    if _same_except_format(actual, wanted):
        return FORMAT
    return WRONG


def python_syntax_error(code: str) -> Optional[str]:
    try:
        ast.parse(code)
    except SyntaxError as e:
        return f'File "main.py", line {e.lineno}\n{type(e).__name__}: {e.msg}'
    return None


def _explain_compile(stderr: str):
    text = (stderr or "").replace("‘", "'").replace("’", "'")
    m = re.search(r":(\d+):\d+:\s*(?:fatal )?error:\s*(.+)", text)
    if m:
        line, msg = int(m.group(1)), m.group(2).strip()
    else:
        found = re.search(r"line (\d+)", text)
        line = int(found.group(1)) if found else None
        msg = (text.strip().splitlines() or ["erro desconhecido"])[-1]

    name = re.search(r"'([^']+)'", msg)
    name = name.group(1) if name else ""
    low = msg.lower()
    if "expected ';'" in low or "expected ',' or ';'" in low:
        return line, "Falta um ponto e vírgula.", "Coloque ; no fim desta linha ou da linha de cima."
    if "undeclared" in low or "was not declared" in low:
        return line, f"'{name}' foi usado sem ter sido declarado.", f"Declare '{name}' antes de usar e confira se o nome está escrito igual."
    if "nameerror" in low:
        return line, f"'{name}' foi usado sem existir.", f"Crie '{name}' antes de usar e confira se o nome está escrito igual."
    if "expected ':'" in low:
        return line, "Faltam os dois pontos.", "Coloque : no fim da linha do if, for, while ou def."
    if "indent" in low:
        return line, "A indentação (os espaços no começo da linha) está errada.", "Alinhe as linhas do mesmo bloco com a mesma quantidade de espaços."
    if "expected" in low or "never closed" in low or "unterminated" in low or "unmatched" in low:
        return line, f"Falta ou sobra um símbolo ({msg}).", "Confira parênteses, chaves e aspas nesta linha e na de cima."
    return line, f"O compilador parou em: {msg}", "Corrija a primeira mensagem de erro e envie de novo."


def _explain_runtime(stderr: str):
    text = stderr or ""
    lines = re.findall(r'File "[^"]+", line (\d+)', text)
    line = int(lines[-1]) if lines else None
    known = [
        ("ZeroDivisionError", "O programa tentou dividir por zero.", "Antes de dividir, verifique se o divisor é diferente de zero."),
        ("ValueError", "Um valor lido não pôde ser convertido para número.", "Se vários valores vêm na mesma linha, use input().split() antes de converter."),
        ("EOFError", "O programa tentou ler mais dados do que a entrada tem.", "Confira quantas linhas de entrada o enunciado descreve."),
        ("IndexError", "O programa acessou uma posição que não existe na lista.", "As posições vão de 0 até len(lista) - 1."),
        ("NameError", "Uma variável ou função foi usada sem existir.", "Crie a variável antes de usar e confira se o nome está escrito igual."),
        ("TypeError", "Uma operação misturou tipos que não combinam.", "Converta o que vem do input() com int() ou float()."),
        ("RecursionError", "A recursão nunca parou.", "Confira o caso base da função."),
    ]
    for key, what, fix in known:
        if key in text:
            return line, what, fix
    return (
        line,
        "O programa encerrou com erro antes de terminar (em C/C++, normalmente é acesso fora do vetor ou divisão por zero).",
        "Confira os índices dos vetores, o & no scanf e se algum divisor pode ser zero.",
    )


def _explain_wrong(actual: str, expected: str) -> str:
    a, e = normalize(actual).split("\n"), normalize(expected).split("\n")
    if len(a) != len(e):
        return f"Seu programa mostrou {len(a)} linha(s), mas o esperado são {len(e)}."
    for i, (x, y) in enumerate(zip(a, e), 1):
        if x != y:
            where = f"Na linha {i} da saída, " if len(e) > 1 else ""
            text = f"{where}o esperado era \"{y}\", mas seu programa mostrou \"{x}\"."
            return text[0].upper() + text[1:]
    return "A saída é diferente da esperada."


def build_feedback(kind: str, total: int, passed: int, failed: Optional[dict] = None,
                   stderr: str = "") -> dict:
    """Monta o diagnostico basico, no mesmo formato que a tela mostra."""
    line = None
    if kind == ACCEPTED:
        what, fix = f"Seu programa passou em todos os {total} testes.", []
    elif kind == COMPILE:
        line, what, how = _explain_compile(stderr)
        fix = [how]
    elif kind == RUNTIME:
        line, what, how = _explain_runtime(stderr)
        fix = [how]
    elif kind == TIMEOUT:
        what = "O programa não terminou a tempo."
        fix = ["Procure um laço que nunca para: a condição precisa ficar falsa em algum momento."]
    elif kind == NO_OUTPUT:
        what = "O programa rodou, mas não imprimiu a resposta."
        fix = ["Imprima o resultado com printf (C), cout (C++) ou print (Python)."]
    elif kind == FORMAT:
        what = _explain_wrong(failed["actual"], failed["expected"]) + " O conteúdo está certo."
        fix = ["Imprima exatamente como no exemplo: espaços, maiúsculas, quebras de linha e casas decimais."]
    else:
        what = _explain_wrong(failed["actual"], failed["expected"])
        fix = ["Faça a conta do teste abaixo no papel e compare com cada passo do seu código."]

    return {
        "kind": kind,
        "title": TITLES[kind],
        "passed": passed,
        "total": total,
        "what_happened": what,
        "how_to_fix": fix,
        "line": line,
        "failed_test": failed,
        "fixed_code": None,
        "source": "basico",
        "videos": [],
    }
