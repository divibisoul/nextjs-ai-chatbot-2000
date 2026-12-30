# Ravana — aprendizado por observações reais das relações N06

**Estado:** candidato local com fonte original restaurada e integração
executável; nenhuma publicação, banco produtivo ou deploy modificado.

Origem histórica: [N07 PR #160](https://github.com/divibisoul/Orquestrador-/pull/160),
Gitlink `integrations/external/ravana`, versão
`c5d5095b2f918657b9261a6b958e2f4f013305cb`.
Foi restaurado o mesmo Gitlink no owner N06
`integrations/soul-upstream/ravana`, URL original
https://github.com/opensource-syndicate/ravana.git (MIT).
O arquivo original `modules/failure_learning_system.py` (blob
`10cc3ee8db8c5baa4f52398c426bb02e9d961c37`, SHA256
`9506191fa458d386cae7b908ed4a618ab47f44b1bfd639fd8e155214edcc297a`)
é verificado antes de extrair a AST exata de FailureCategory,
get_failure_insights e _get_improvement_trends. O latter retorna
lista vazia do original quando não há protótipos. Não criamos
protótipos falsos; nenhum LLM, shell, código autônomo, mecanismo
de auto-modificação ou publicação é executado.

## FPLR e manifestação

- F-RAVANA-01: N06 compõe relações de aprendizado; N07 é o dono
  da execução neural, SARA o gate estrutural. A reflexão é
  derivada da evidência do resultado, não autoridade de mutação.
- P-RAVANA-01: geração de observação, sustentação de sua identidade
  e transformação em categoria/testemunho de aprendizado relacional.
  CC×CC examina as próprias categorias; RO×RO testa que recusa
  protetiva não é falha; CC×RO cria a projeção verificável;
  RO×CC reabre observações não confirmadas, sem inventar causas.
- L-RAVANA-01: distinguir falha observada de etapa, proteção
  deliberada, não execução intencional, efeito ambíguo e confirmação.
  Falha de observador não muda o resultado canônico nem autoriza
  nova tentativa. Não inferir persistência, causa raiz ou aumento
  de qualidade neural do recebimento de um ACK.
- R-RAVANA-01: converter somente as etapas reais da composição
  N06 em fatos limitados e categorias upstream, sem dados pessoais,
  detalhes brutos de erro, vetores, correlações ou resultado completo
  do provedor. Gate negado/401/403 é guardBlocks, não falha do
  treinamento. Dimensão comprovadamente diferente é wrong_assumption;
  dimensão não observada é incomplete_knowledge. Falha de transporte
  comprovada é technical_error; demais bloqueios sem causa confirmada
  são unknown. Efeito ambíguo fica separado e não é classificado como
  falha de mutação confirmada. Os contadores medem etapas, não incidentes
  independentes.
- R-RAVANA-02: a função nativa agrega categorias e marcadores de
  fatos operacionais verificados, sem produzir lições inventadas,
  sem protótipos. Conferir contagem, categorias e fatos em ambos
  os sentidos. Retorno por execução, sem histórico global,
  sem nova memória. 16 passos/16 KiB de entrada, 64 KiB de
  saída, dois processos simultâneos, prazo 3 s; pressão/fonte
  inválida deixa UNCONFIRMED ou UNCONFIRMED_BUSY.
- R-RAVANA-03: o resultado de `executeN06LearningAffinity`
  acrescenta somente opt-in o testemunho Ravana. O novo diagnóstico
  **somente leitura** `learning.affinity.inspect@1.0.0` é
  registrado no mesmo N06Processor e divulgado como executável
  apenas com configuração e HMAC forte. Usa correlação do
  envelope Mesh autenticado, só aceita objeto vazio; rejeita
  vetores com 400 e ausência de HMAC com 401. Invoca apenas
  parâmetros N07 e capacidade SARA; não expõe respostas brutas,
  não dá acesso remoto à mutação neural. Autoridade única
  N06Processor permanece verificada.
- JACÓ-RETRO-01: distingue no degrau anterior uma oportunidade de
  revisar a hipótese dimensional de uma proteção que funcionou,
  e uma falha de comunicação de uma mutação ambígua. O fruto
  retorna ao próprio N06 por categoria e regra observada, e ao
  diagnóstico autenticado pelo Mesh. Altura: SARA/N06/N07;
  comprimento: gate→execução/recusa→observação→retorno;
  profundidade: ID da fonte, fatos, status e limites. O passado
  permanece em seu registro original, futuro pode reexaminar
  os fatos com novas evidências, não autoriza execução ilimitada.

## Prova local nativa

A composição N06 real fez requisições HMAC ao N07 candidato
`2abf30e9...` e consulta bearer ao SARA candidato `3264c431...`.

1. Gate estrutural permitido e execução existente neural.learn:
   N07 mudou saída real de 0,04995837 para 0,09966798 por oito valores;
   Ravana confirmou zero etapas de falha, sem afirmar durabilidade.
2. Vetores de duas posições com provedor de oito: não houve mutação,
   saída posterior idêntica; Ravana confirmou uma categoria
   wrong_assumption, com fato da restrição dimensional.
3. Token SARA inválido: três observações de proteção (duas
   recusas SARA, uma execução N07 não tentada), zero falhas
   atribuídas ao neural; saída idêntica.
4. Porta local N07 indisponível: fallo técnico observado e dimensão
   não conhecida, duas etapas categorizadas; nenhuma mutação tentada
   e saída após restaurar conexão idêntica.
5. Aplicativo N06 Next real, rota `/api/soul-mesh`: solicitação
   autenticada do peer N05 com capability nova devolveu resposta
   assinada e correlacionada, consulta real N07/SARA, recibo Ravana
   verificado, NOT_REQUESTED. Sem HMAC 401; vetor indevido 400;
   descoberta mostra handler executável. Não há dados de
   sessão ou autorização de treinamento nessa rota.
6. Testes de contrato adicionais de efeito ambíguo, falta de
   configuração e proteção contra saída de detalhe privado.

## Operação local / limites

Restaurar o Gitlink com `git submodule update --init integrations/soul-upstream/ravana`,
verificar o pin. Definir no operador local autorizado
`N06_RAVANA_PYTHON` (Python local absoluto),
`N06_RAVANA_BRIDGE` (caminho absoluto
`integrations/ravana-reflection/insights.py`) e
`N06_RAVANA_BRIDGE_SHA256`. Diretórios/arquivos protegidos;
a verificação de hash não substitui controles do host.
A execução usa Python isolado -I -B, sem credenciais herdadas
e sem shell. Sem opção, a composição anterior permanece.
A inspeção Mesh exige HMAC configurado e não aceita dados
de treinamento. Desativar removendo configuração na instância
autorizada. Não foi implantado servidor Ravana, memória
durável, auto-modificação, criação de protótipo ou LLM;
não afirmamos funcionamento produtivo do SOUL inteiro.
