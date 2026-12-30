# Cognitive Workspace — seleção de contexto no N06

**Arquivo histórico recuperado:** a evidência abaixo pertence ao candidato local fdb4f337ca347781e7beb783c640bcb5de6de3b8, não à execução atual. Conferir adendo de reconciliação separado.

**Estado:** candidato local, fonte e função original comprovadas; nenhuma
publicação, acesso a dados produtivos ou implantação remota.

Origem histórica [N07 PR #160](https://github.com/divibisoul/Orquestrador-/pull/160),
Gitlink `integrations/external/cognitive-workspace`, revisão
`6740fc3b69a842ccc49663ac6c371600d0d9fc2e`. Restaurada a mesma versão no
owner N06, `integrations/soul-upstream/cognitive-workspace`, URL
https://github.com/tao-hpu/cognitive-workspace.git, MIT. Arquivo
`cognitive_workspace_poc.py`, blob Git
`b4409ad03935e114fec7cbbb11dbcb7e1a820c75`, SHA256
`2c4562a8424dd4fe93bea870a9bbbb2799eaad78441b74f9166d03eb12a51a40`.
Somente o corpo original de `CognitiveWorkspace._assess_relevance`
é executado da AST validada por hash, sem importar o POC, sem constructor,
sem MOCK LLM, vetores fictícios, API keys, embeddings ou autonomia.
A função retorna a proporção própria upstream de palavras da consulta
encontradas como substring no conteúdo. Isso é uma relação lexical,
não semântica ou verdade.

## Fundamento, princípio, leis, regras e manifestação

- F-CW-01: identidade e proveniência precedem seleção. O chamador
  possui os candidatos; N06 compõe o contexto, não é um novo
  armazenamento ou autoridade de acesso.
- P-CW-01: geração dos candidatos/consulta; sustentação da identidade
  e do registro original; transformação em ordenação explicável
  que retorna ao chamador pelo Mesh, preservando toda a genealogia.
  O escore nativo e a testemunha complementar não são confundidos.
- L-CW-01: substring não prova correspondência de palavra, e
  correspondência de palavra não prova significado. A revisão
  confirmou que `rede` ocorre em `parede` no mecanismo upstream.
  A comparação complementar N06 utiliza tokens Unicode completos
  normalizados NFC, sem adulterar nem ocultar a pontuação original.
- R-CW-01: IDs únicos, conteúdo fornecido pelo chamador,
  máximo 64 candidatos de 8 KiB, consulta 2 KiB e 64 tokens,
  limite 256 KiB de projeção e 64 KiB de retorno, 2 processos de
  verificação simultâneos, prazo 3 s. IDs/índices e hashes
  SHA256 de conteúdo/consulta preservados; sem reter texto, sem
  expor conteúdo bruto no retorno, sem acessar memória alheia.
- R-CW-02: retornar o escore nativo exato, contagem de tokens
  completos, posição inicial e justificativa. Separar
  WHOLE_TOKEN_OVERLAP; NORMALIZED_TOKEN_ONLY (ex. pontuação
  produziu escore upstream zero); SUBSTRING_ONLY_UNCONFIRMED; e
  NO_LEXICAL_SIGNAL. Ordenar por tokens completos, depois pontuação
  upstream e posição original, sem eliminar nenhum candidato.
  Apenas candidatos com token completo podem entrar na seleção
  limitada solicitada. Sem relação lexical, retornar conjunto
  vazio de selecionados e todos os candidatos preservados.
  Fonte/bridge indisponível: UNCONFIRMED; sem pontuação inventada
  nem seleção. Sem configuração, OPTION_DISABLED.
- R-CW-03: `support.context.rank@1.0.0` é capacidade optativa
  somente leitura do N06Processor já existente, declarada e
  anunciada executável se configuração e HMAC presentes; rota
  Mesh exige assinatura forte, mantém correlação, recusa ID
  duplicado/consulta inválida com HTTP400. N06 não acessa
  memória nem ferramenta externa; não infere permissões a partir
  da pontuação. `support.context` original continua igual.
  O escopo de acesso é a própria solicitação assinada; não
  se afirma isolamento de usuário do Mesh inteiro.
- JACÓ-RETRO-01: CC×CC investiga a falsa relação de substring;
  RO×RO testa limitações da própria regra; CC×RO acrescenta
  testemunha independente; RO×CC mantém escore anterior e reabre
  casos sem relação. Altura: contexto→N06→consumidor; comprimento:
  entrada→pontuação→retorno; profundidade: identidade, limitação,
  correlação, qualidade da evidência. O passado e sua versão
  permanecem sem reescrita, o presente manifesta o fruto,
  o futuro exige reavaliação da recuperação semântica real.

## Evidência nativa

No aplicativo N06 Next nativo, uma requisição N05 autenticada
para consulta sintética "rede memória" retornou quatro candidatos
intactos, ordenação e seleção de dois. "rede memória temporal":
escore nativo 2/3, dois tokens; "rede neural": 1/3, um token;
"parede azul": escore upstream também 1/3, porém zero token
completo, SUBSTRING_ONLY_UNCONFIRMED e não selecionado; culinária:
escore 0. "rede!" perante "rede neural" apresentou escore original
0 e uma correspondência normalizada, explicitamente distinguida.
Consulta não relacionada: nenhum selecionado, quatro preservados.
Sem assinatura: 401; IDs duplicados/consulta inválida: 400.
Descoberta anuncia capability executável, legado support.context
continua ecoando sua entrada como antes. Coexistência: a
inspeção Ravana também funcionou no mesmo N06, com N07 e SARA
reais, efeito neural NOT_REQUESTED. 56 testes de contrato, dois
testes reais Mesh, autoridade única PASS. TypeScript mantém
os 13 diagnósticos preexistentes, zero novos.

## Ativação e limites

Em instância local autorizada, materializar
`git submodule update --init integrations/soul-upstream/cognitive-workspace`,
verificar pin e ativar os caminhos absolutos
`N06_CW_PYTHON`, `N06_CW_BRIDGE` (bridge
`integrations/cognitive-workspace-ranking/score.py`) e
`N06_CW_BRIDGE_SHA256`, além do Mesh HMAC existente.
O processo Python é local, sem shell, isolado -I -B,
sem credenciais herdadas, e recebe apenas conteúdos
fornecidos para pontuação, sem IDs nem persistência.
Proteger arquivos/diretórios contra alterações não autorizadas;
hash não constitui assinatura de distribuição ou isolamento
do host. Desabilitar removendo as variáveis na instância
autorizada, preservando a rota anterior e os dados.
Não há prova de mecanismo de embeddings, recuperação semântica,
llm/POC completo, memória durável, julgamento de verdade,
nem funcionamento produtivo do ecossistema inteiro.
