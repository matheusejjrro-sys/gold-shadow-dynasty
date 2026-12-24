# 金 SHADOW — Dinastia 300 Anos

> Simulador de estratégia financeira, geopolítica e sucessão dinástica de **300 anos** — partindo de **R$ 150,00 no Ano 1 — Dia 1** até o controle de holdings globais, manipulação narrativa e **28 jurisdições fiscais**.

![Brasão 金 SHADOW](www/assets/icon.png)

## Paleta Imperial & Arquitetura
- **Estética Neo-Noir de Luxo**: preto obsidiana (`#050505` / `#06080d` / `#07090e`), dourado escovado (`#D4AF37` / `#f5d36c`), verde de alta (`#2ecc71`) e vermelho de queda (`#e74c3c`).
- **Raiz única `www/`** com caminhos em minúsculas (`css/`, `js/`, `assets/scenes/`, `assets/intro.mp4`), renderizador único no `#canvas-panel` (sem camadas duplicadas no DOM) e empacotamento **Capacitor 7 para Android**.
- **100% Offline-Ready**: áudio procedural via Web Audio API, vídeo de introdução embutido (`assets/intro.mp4` com fallback automático caso o WebView bloqueie autoplay), 7 cenários cinematográficos e `localStorage` assinado.

## Sistemas Principais

1. **Carreira & 4 Minigames Interativos**
   - Escada de 7 cargos: *Entregador Noturno → Carga no Porto → Assistente de Escritório → Analista de Mesa Júnior → Gestor de Portfólio → Diretor de Fundo → Arquiteto Soberano*.
   - Minigames de precisão e risco (*Rota Expressa*, *Triagem de Contêiner*, *Auditoria Relâmpago*, *Arbitragem de Tela*, *Pacto de Alavancagem*) que multiplicam ganhos e XP até **1.85×**.

2. **Mercado de Capitais**
   - 10 ações ordinárias (`BBAS3`, `AURB3`, `SOLR3`, `FERO3`, `KAGE3`, `VALE3`, `PETR4`, `NVDT3`, `VRTX3`, `SHDW3`), 5 FIIs com dividendos mensais (`IMOB11`, `LOGX11`, `AGRO11`, `GLDI11`, `DATA11`) e Títulos Soberanos dinâmicos conforme o país-sede.
   - Preço médio, sparklines SVG em tempo real, slippage de liquidez e imposto por jurisdição.

3. **Câmbio, Golden Visas & 28 Jurisdições (Mapa-Múndi Interativo)**
   - 6 blocos geopolíticos: América do Sul (BR, UY, CL, AR), América do Norte (US, CA, MX), Europa (PT, CH, GB, LU, IE, DE, EE), Ásia-Pacífico (SG, JP, KR, AU, IN, NZ), Oriente Médio (AE, SA, QA) e Centros Offshore (MC, KY, BM, MT, HK).
   - Câmbio dinâmico, spread, Exit Tax, Golden Visa, imposto de herança, estabilidade política, risco de guerra/sanção, bônus setoriais e **Cofre Blindado** (imune ao imposto sucessório direto).

4. **Shadow Press (Guerra de Narrativas)**
   - Campanhas de *Rumor (-12%)*, *Hype (+12%)*, *Vazamento de Dossiê (-22%)*, *Desmentido Estratégico*, *Campanha Coordenada (+28%)* e *Guerra de Narrativa* contra rivais dinásticos.
   - Radar regulatório de calor, multas e bloqueio temporário de pregão.

5. **Biblioteca, Rituais & Saúde**
   - Ciclos de Café + Leitura, Descanso, Clínica Privada e **12 tratados permanentes** com passivos cumulativos (dividendos, longevidade, desconto de Exit Tax, resistência a auditorias, poder da Shadow Press e receita de holdings).

6. **Império, Rivais & Sucessão Dinástica (300 Anos)**
   - Constituição de Holding Soberana com 6 cadeias produtivas (*Energia*, *Mineração*, *Logística*, *Tecnologia*, *Mídia*, *Finanças*) e sinergias verticais (+18%).
   - 4 Rivais Dinásticos (*Casa Valença*, *Kurogane Syndicate*, *Sterling-Vane Capital*, *Vostok Sovereign Trust*).
   - **Conselho de Sucessão**: morte natural, colapso ou abdicação abrem escolha entre 3 herdeiros com idade, saúde, foco, lealdade e traço dominante (*Predador de Liquidez*, *Tecnocrata*, *Barão Fiscal*, *Sombra Midiática*, *Estrategista Geopolítico*, *Patriarca Estóico*).

7. **IntegrityGuard (Integridade Client-Side)**
   - Validação estrita de faixas numéricas (bloqueia `NaN`, `Infinity`, saldos/cotas negativos e overflows).
   - Envelope assinado por checksum multi-rodadas no `localStorage` e backups portáveis (`SHADOW1.*`).
   - Kill-switch imediato que trava a sessão e limpa apenas o save corrompido (lembrando que no Android o JS não remove o `.apk` do sistema operacional).

## Estrutura do Repositório

```
www/
  index.html
  manifest.json
  css/shadow.css
  js/
    app.js
    state.js
    animator.js
    ui.js
    audio.js
    integrity.js
    dynasty.js
    empire.js
    minigames.js
    worldmap.js
    data/
      countries.js    (28 países)
      markets.js      (ações, FIIs, carreiras, livros, setores, rivais)
      events.js       (choques macro, dilemas, manchetes)
  assets/
    icon.png
    intro.mp4
    scenes/
      cover.jpg
      room_work.jpg
      market_trading.jpg
      fx_migration.jpg
      library_ritual.jpg
      shadow_press.jpg
      empire_war_room.jpg
android/              (Projeto Capacitor 7 Android em landscape)
tests/
  integrity.test.mjs
  economy-sim.mjs
  e2e-playwright.py
.github/workflows/
  build-apk.yml       (Build automático do APK na main)
  pages.yml           (Deploy web jogável no GitHub Pages)
```

## Como Rodar e Testar

```bash
npm install
npm test                    # IntegrityGuard + Simulação econômica de 30 dias e 300 anos
npx cap sync android        # Sincroniza www/ com android/
cd android && ./gradlew assembleDebug
```

## Download do APK (GitHub Actions)
Cada push na branch `main` executa os testes automatizados e gera o artefato **`kin-shadow-android-apk`** (`kin-shadow-debug.apk`) na aba **Actions** do repositório.
