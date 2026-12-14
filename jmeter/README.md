# Testes de desempenho com JMeter

Testes de carga e de stress da API do MedAgenda, feitos com o Apache JMeter na Entrega Final da disciplina de Teste de Software.

## Conteúdo da pasta

| Arquivo / pasta | O que é |
|---|---|
| `carga.jmx` | Teste de carga: 50 usuários simultâneos por 5 minutos (RNF03) |
| `stress.jmx` | Teste de stress: degraus de usuários até a API quebrar, seguidos de recuperação |
| `usuarios.csv` | Contas do seed usadas no login (uma por linha, lidas em rodízio pelos usuários virtuais) |
| `resultados/carga.jtl` | Registro de cada requisição do teste de carga |
| `resultados/stress.jtl` | Registro de cada requisição do teste de stress (até 2.000 usuários) |
| `resultados/stress-800.jtl` | Registro da primeira execução do stress (até 800 usuários) |
| `relatorios/carga/`, `relatorios/stress/`, `relatorios/stress-800/` | Relatórios HTML gerados pelo JMeter (abrir o `index.html` de cada pasta) |

## Pré-requisitos

- Docker e Docker Compose
- Java 17 ou superior
- Apache JMeter 5.6.3 (https://jmeter.apache.org/download_jmeter.cgi)

## Como executar

1. Na raiz do repositório, suba o sistema e recarregue os dados de teste:

   ```
   docker compose up -d --build
   docker compose exec api npm run seed
   ```

2. Entre na pasta `jmeter` e crie as pastas de saída:

   ```
   cd jmeter
   mkdir resultados relatorios
   ```

3. Rode o teste de carga em modo não gráfico (CLI), gerando o relatório HTML no final:

   ```
   <JMETER>\bin\jmeter.bat -n -t carga.jmx -l resultados\carga.jtl -f -e -o relatorios\carga
   ```

4. Rode o teste de stress (dura cerca de 27 minutos):

   ```
   <JMETER>\bin\jmeter.bat -n -t stress.jmx -l resultados\stress.jtl -f -e -o relatorios\stress -Jjmeter.reportgenerator.overall_granularity=10000
   ```

   Substitua `<JMETER>` pela pasta onde o JMeter foi extraído. No Linux ou macOS, use `jmeter` no lugar de `jmeter.bat` e `/` no lugar de `\`.

   Durante o stress, deixe outro terminal aberto com `docker stats` para acompanhar CPU e memória dos contêineres.

Os planos usam as variáveis `HOST` (padrão `localhost`) e `PORTA` (padrão `3000`), definidas no Test Plan. A pasta `relatorios\<nome>` precisa estar vazia ou não existir antes de cada execução.

### Se o relatório HTML do stress falhar

Quando há requisições com erro, a mensagem da asserção é gravada no `.jtl` em várias linhas, e o gerador de relatórios do JMeter 5.6.3 falha com `latencyVsRequest ... does not exist or is not readable`. O teste em si não é afetado. Foi o que aconteceu no stress até 2.000 usuários. Para gerar o relatório, crie uma cópia do `.jtl` com essas quebras de linha trocadas por espaços (precisa do Node.js) e gere o relatório a partir dela:

```
node -e "const fs=require('fs');const t=fs.readFileSync(process.argv[1],'utf8');const a=String.fromCharCode(34);let o='',q=false;for(const c of t){if(c===a)q=!q;o+=q&&(c==='\n'||c==='\r')?' ':c}fs.writeFileSync(process.argv[2],o)" resultados\stress.jtl resultados\stress-limpo.jtl
rmdir /s /q temp
set HEAP=-Xms1g -Xmx4g -XX:MaxMetaspaceSize=256m
<JMETER>\bin\jmeter.bat -g resultados\stress-limpo.jtl -o relatorios\stress -Jjmeter.reportgenerator.overall_granularity=10000
```

Os números não mudam, só o texto das mensagens de erro. O relatório em `relatorios/stress` foi gerado dessa forma. A cópia `stress-limpo.jtl` não foi enviada ao repositório porque é igual ao `stress.jtl` e tem 88 MB.

## Cenário simulado

Cada usuário virtual faz login uma única vez e depois repete, com pausa aleatória de 1 a 3 segundos entre as requisições:

| Nº | Requisição | Endpoint |
|---|---|---|
| 01 | Login | `POST /api/auth/login` |
| 02 | Painel inicial | `GET /api/dashboard` |
| 03 | Notificações não lidas | `GET /api/notificacoes/contagem` |
| 04 | Médicos ativos | `GET /api/medicos` |
| 05 | Horários livres (RNF03) | `GET /api/medicos/{id}/horarios?data=<amanhã>` |
| 06 | Agenda do dia (RNF03) | `GET /api/consultas?data=<hoje>` |

Toda resposta diferente de `200` é contada como erro.

## Degraus do teste de stress

Cada degrau dura 2 minutos, com subida de 20 segundos. Depois do pico ficam 3 minutos só com 50 usuários, para observar a recuperação.

| Degrau | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | Recuperação |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Usuários | 50 | 100 | 200 | 400 | 600 | 800 | 1000 | 1200 | 1400 | 1600 | 1800 | 2000 | 50 |

Critério de ruptura: mais de 5% de erros ou p95 acima de 5 segundos.

## Resultados obtidos

Ambiente: AMD Ryzen 9 7900X, 16 GB de RAM, Windows 11, sistema rodando em Docker na mesma máquina do JMeter.

- **Carga (50 usuários, 5 min):** 6.698 requisições, 0% de erro, p95 de 4 ms nos dois endpoints do RNF03. O RNF03 foi atendido.
- **Stress:**
  - a vazão cresceu junto com os usuários até cerca de 1.400 usuários (aprox. 650 req/s) e depois parou de crescer;
  - o RNF03 deixou de ser atendido com 1.800 usuários;
  - a ruptura ocorreu com 2.000 usuários (p95 geral de 5,96 s);
  - o login foi a operação mais lenta e o principal gargalo;
  - com a volta para 50 usuários, os tempos retornaram a poucos milissegundos, sem erros.

Uma primeira execução do stress, só até 800 usuários, não chegou à ruptura. O resultado dela está em `relatorios/stress-800`.

A análise completa está no documento da Entrega Final.
