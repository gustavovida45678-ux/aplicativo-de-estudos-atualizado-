import { CheckCircle2, XCircle, Wand2, HelpCircle, Calendar as CalendarIcon } from 'lucide-react';

const shown = (text) => (text || '').replace(/\n+$/, '') || '(nada)';

const JudgeVerdict = ({ result, onApplyFix, onAsk, onReview }) => {
  const f = result.feedback;
  if (!f) return null;
  const ok = result.summary.accepted;
  const partial = ok && result.runOnly;
  const test = f.failed_test;

  return (
    <div className={`jv ${ok ? 'jv-ok' : 'jv-fail'}`} data-testid="judge-verdict">
      <div className="jv-head">
        {ok ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
        <b>{partial ? 'Passou no 1º teste' : f.title}</b>
        {!partial && <span>{f.passed} de {f.total} testes</span>}
      </div>

      <p className="jv-what">
        {partial ? 'Agora clique em "Enviar para o juiz" para testar todos os casos.' : f.what_happened}
      </p>

      {!ok && (
        <>
          {f.how_to_fix.length > 0 && (
            <div className="jv-section">
              <h4>Como corrigir{f.line ? ` (linha ${f.line})` : ''}</h4>
              <ol>{f.how_to_fix.map((step, i) => <li key={i}>{step}</li>)}</ol>
            </div>
          )}

          {test && (
            <div className="jv-section">
              <h4>Teste {test.index}</h4>
              <div className="jv-compare">
                <div><small>Entrada</small><pre>{shown(test.input)}</pre></div>
                <div><small>Esperado</small><pre>{shown(test.expected)}</pre></div>
                <div className="jv-got"><small>Seu programa mostrou</small><pre>{shown(test.actual)}</pre></div>
              </div>
            </div>
          )}

          {result.compile?.stderr && (
            <details>
              <summary>Mensagem do compilador</summary>
              <pre>{result.compile.stderr}</pre>
            </details>
          )}

          {f.fixed_code && (
            <details>
              <summary>Ver solução corrigida (passou em todos os testes)</summary>
              <pre>{f.fixed_code}</pre>
              <button type="button" className="jv-apply" onClick={() => onApplyFix(f.fixed_code)}>
                <Wand2 size={14} /> Usar no editor
              </button>
            </details>
          )}

          {f.videos?.length > 0 && (
            <details>
              <summary>Videoaulas sobre o assunto</summary>
              <ul>
                {f.videos.map((v) => (
                  <li key={v.url}><a href={v.url} target="_blank" rel="noopener noreferrer">{v.title}</a></li>
                ))}
              </ul>
            </details>
          )}

          <div className="jv-actions">
            <button type="button" onClick={onAsk}><HelpCircle size={14} /> Tirar dúvida</button>
            <button type="button" onClick={onReview}><CalendarIcon size={14} /> Agendar revisões</button>
          </div>
        </>
      )}
    </div>
  );
};

export default JudgeVerdict;
