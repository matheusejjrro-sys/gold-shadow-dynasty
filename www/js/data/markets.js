/**
 * Capital markets (Stocks, FIIs), Career ladder, Library treatises, Holding sectors,
 * and Rival Dynasties for 金 SHADOW.
 */

export const ASSETS = [
  // ── Ações Ordinárias (10) ──────────────────────────────────────────
  {
    ticker: 'BBAS3', name: 'Banco Imperial do Brasil', type: 'stock', sector: 'financas',
    basePrice: 28.40, vol: 0.022, drift: 0.00045, divYieldMonthly: 0.0055, liquidity: 0.96,
    region: 'sa', desc: 'Banco estatal de liquidez massiva e dividendos resilientes sob juros altos.',
  },
  {
    ticker: 'AURB3', name: 'Aurum Mineração & Ouro', type: 'stock', sector: 'mineracao',
    basePrice: 44.80, vol: 0.032, drift: 0.00048, divYieldMonthly: 0.0032, liquidity: 0.88,
    region: 'sa', desc: 'Produtora de ouro e metais raros. Proteção clássica em choques geopolíticos.',
  },
  {
    ticker: 'SOLR3', name: 'Solari Energia Limpa', type: 'stock', sector: 'energia',
    basePrice: 19.60, vol: 0.035, drift: 0.00055, divYieldMonthly: 0.0020, liquidity: 0.84,
    region: 'sa', desc: 'Transição solar e hidrogênio verde com alavancagem em cortes de juros.',
  },
  {
    ticker: 'FERO3', name: 'Ferrovia & Aço Meridional', type: 'stock', sector: 'logistica',
    basePrice: 36.20, vol: 0.028, drift: 0.00042, divYieldMonthly: 0.0040, liquidity: 0.86,
    region: 'sa', desc: 'Malha pesada de escoamento de minérios e grãos para portos do Atlântico.',
  },
  {
    ticker: 'KAGE3', name: 'Kage Cyber & Defesa', type: 'stock', sector: 'tecnologia',
    basePrice: 62.50, vol: 0.044, drift: 0.00062, divYieldMonthly: 0.0010, liquidity: 0.80,
    region: 'ap', desc: 'Cibersegurança, IA tática e sistemas soberanos. Dispara em crises e guerras.',
  },
  {
    ticker: 'VALE3', name: 'Meridian Commodities SA', type: 'stock', sector: 'mineracao',
    basePrice: 58.10, vol: 0.030, drift: 0.00044, divYieldMonthly: 0.0062, liquidity: 0.94,
    region: 'sa', desc: 'Gigante global de minério de ferro e níquel sensível à demanda asiática.',
  },
  {
    ticker: 'PETR4', name: 'Petra Energia Soberana', type: 'stock', sector: 'energia',
    basePrice: 34.70, vol: 0.031, drift: 0.00046, divYieldMonthly: 0.0072, liquidity: 0.95,
    region: 'me', desc: 'Exploração em águas profundas. Alta volatilidade com dividendos extraordinários.',
  },
  {
    ticker: 'NVDT3', name: 'NovaData Semicondutores', type: 'stock', sector: 'tecnologia',
    basePrice: 128.00, vol: 0.048, drift: 0.00072, divYieldMonthly: 0.0008, liquidity: 0.91,
    region: 'na', desc: 'Líder global em aceleradores de computação e nuvem soberana.',
  },
  {
    ticker: 'VRTX3', name: 'Vortex Logística Global', type: 'stock', sector: 'logistica',
    basePrice: 41.90, vol: 0.025, drift: 0.00043, divYieldMonthly: 0.0038, liquidity: 0.82,
    region: 'eu', desc: 'Frota de contêineres e terminais estratégicos nos estreitos mundiais.',
  },
  {
    ticker: 'SHDW3', name: 'Shadow Media Syndicate', type: 'stock', sector: 'midia',
    basePrice: 24.30, vol: 0.040, drift: 0.00050, divYieldMonthly: 0.0025, liquidity: 0.72,
    region: 'eu', desc: 'Agência global de inteligência, mídia financeira e controle de narrativas.',
  },

  // ── FIIs / REITs com dividendos mensais (5) ────────────────────────
  {
    ticker: 'IMOB11', name: 'FII Torres Obsidian', type: 'fii', sector: 'financas',
    basePrice: 102.00, vol: 0.011, drift: 0.00018, divYieldMonthly: 0.0086, liquidity: 0.90,
    region: 'sa', desc: 'Lajes corporativas AAA nos distritos financeiros. Aluguel mensal sólido.',
  },
  {
    ticker: 'LOGX11', name: 'FII Galpões & Portos', type: 'fii', sector: 'logistica',
    basePrice: 88.50, vol: 0.012, drift: 0.00020, divYieldMonthly: 0.0092, liquidity: 0.88,
    region: 'sa', desc: 'Centros de distribuição de alta demanda logística e contratos atípicos.',
  },
  {
    ticker: 'AGRO11', name: 'Fiagro Terras do Sul', type: 'fii', sector: 'mineracao',
    basePrice: 11.40, vol: 0.016, drift: 0.00019, divYieldMonthly: 0.0108, liquidity: 0.82,
    region: 'sa', desc: 'CRAs e fazendas produtivas com renda acessível para iniciantes de R$ 150.',
  },
  {
    ticker: 'GLDI11', name: 'FII Cofre Bullion & Papel', type: 'fii', sector: 'financas',
    basePrice: 95.80, vol: 0.013, drift: 0.00017, divYieldMonthly: 0.0096, liquidity: 0.86,
    region: 'oh', desc: 'Recebíveis indexados à inflação e títulos lastreados em reservas metálicas.',
  },
  {
    ticker: 'DATA11', name: 'FII Data Centers Soberanos', type: 'fii', sector: 'tecnologia',
    basePrice: 118.40, vol: 0.014, drift: 0.00025, divYieldMonthly: 0.0084, liquidity: 0.79,
    region: 'na', desc: 'Infraestrutura crítica de cabos submarinos e servidores hiperescala.',
  },
];

export const ASSET_BY_TICKER = Object.fromEntries(ASSETS.map((a) => [a.ticker, a]));

export const CAREERS = [
  {
    id: 'entregador', title: 'Entregador Noturno', levelReq: 1, focusReq: 0,
    payBrl: 42, energyCost: 24, healthCost: 2.2, xpGain: 16,
    minigame: 'delivery', minigameName: 'Rota Expressa',
    desc: 'Moto na chuva, corridas noturnas e cada real contado para sair do zero.',
  },
  {
    id: 'porto', title: 'Carga no Porto', levelReq: 2, focusReq: 0,
    payBrl: 82, energyCost: 28, healthCost: 3.2, xpGain: 24,
    minigame: 'cargo', minigameName: 'Triagem de Contêiner',
    desc: 'Turnos pesados no cais. Ganho dobrado e visão real da logística de exportação.',
  },
  {
    id: 'escritorio', title: 'Assistente de Escritório', levelReq: 4, focusReq: 25,
    payBrl: 165, energyCost: 24, healthCost: 1.8, xpGain: 36,
    minigame: 'timing', minigameName: 'Auditoria Relâmpago',
    desc: 'Planilhas, café frio e primeiros contatos dentro de uma corretora regional.',
  },
  {
    id: 'analista', title: 'Analista de Mesa Júnior', levelReq: 7, focusReq: 40,
    payBrl: 390, energyCost: 26, healthCost: 2.2, xpGain: 54,
    minigame: 'arbitrage', minigameName: 'Arbitragem de Tela',
    desc: 'Acompanhando fluxo institucional, spreads cambiais e balanços trimestrais.',
  },
  {
    id: 'gestor', title: 'Gestor de Portfólio', levelReq: 11, focusReq: 52,
    payBrl: 980, energyCost: 28, healthCost: 2.8, xpGain: 82,
    minigame: 'arbitrage', minigameName: 'Execução Institucional',
    desc: 'Movendo milhões em ordens ocultas sob pressão direta dos conselhos.',
  },
  {
    id: 'diretor', title: 'Diretor de Fundo', levelReq: 16, focusReq: 62,
    payBrl: 2600, energyCost: 30, healthCost: 3.2, xpGain: 130,
    minigame: 'negotiation', minigameName: 'Mesa de Conselho',
    desc: 'Alavancagem institucional, acesso a private placements e reuniões com ministros.',
  },
  {
    id: 'arquiteto', title: 'Arquiteto Soberano', levelReq: 22, focusReq: 72,
    payBrl: 7600, energyCost: 32, healthCost: 3.8, xpGain: 210,
    minigame: 'negotiation', minigameName: 'Pacto Dinástico',
    desc: 'Você não trabalha por salário — você cobra taxas de arquitetura sobre fluxos inteiros.',
  },
];

export const BOOKS = [
  { id: 'juros', title: 'A Mecânica do Capital Composto', costBrl: 220, bonus: { divMult: 0.08 }, desc: '+8% em todos os dividendos mensais de FIIs e ações.' },
  { id: 'estoico', title: 'Manual de Disciplina Fria', costBrl: 380, bonus: { burnoutResist: 0.20 }, desc: '-20% desgaste de saúde em turnos de trabalho e estudo.' },
  { id: 'macro', title: 'Ciclos Soberanos & Dívida', costBrl: 900, bonus: { xpMult: 0.14 }, desc: '+14% XP ganho em trabalho, estudo e operações.' },
  { id: 'narrativa', title: 'Engenharia do Consenso', costBrl: 2400, bonus: { pressPower: 0.20 }, desc: '+20% impacto nas campanhas da Shadow Press.' },
  { id: 'cambio', title: 'Arquitetura de Moedas Fortes', costBrl: 5200, bonus: { fxSpreadCut: 0.30 }, desc: '-30% spread em conversões cambiais.' },
  { id: 'direito', title: 'Labirintos do Fisco Global', costBrl: 12000, bonus: { auditResist: 0.25 }, desc: '-25% chance de auditoria e multas regulatórias.' },
  { id: 'guerra', title: 'Arte da Guerra Financeira', costBrl: 28000, bonus: { rivalDef: 0.25 }, desc: '+25% poder ofensivo/defensivo contra rivais dinásticos.' },
  { id: 'trust', title: 'Trusts & Linhagens Seculares', costBrl: 65000, bonus: { exitTaxCut: 0.30, inheritCut: 0.20 }, desc: '-30% Exit Tax e -20% imposto de herança global.' },
  { id: 'midia', title: 'O Quarto Poder Oculto', costBrl: 140000, bonus: { heatDecay: 1.5 }, desc: 'Resfriamento diário acelerado do calor regulatório.' },
  { id: 'energia', title: 'Geopolítica do Barril e do Sol', costBrl: 320000, bonus: { holdingYield: 0.12 }, desc: '+12% receita diária das subsidiárias da holding.' },
  { id: 'longevidade', title: 'Tratado de Vitalidade Imperial', costBrl: 750000, bonus: { maxAgeBonus: 8 }, desc: '+8 anos de longevidade biológica para toda a linhagem.' },
  { id: 'coroa', title: 'Códice dos 300 Anos', costBrl: 2200000, bonus: { divMult: 0.12, holdingYield: 0.18, inheritCut: 0.15 }, desc: 'Síntese suprema: +12% dividendos, +18% holdings, -15% herança.' },
];

export const SECTORS = [
  { id: 'energia', name: 'Energia & Petróleo', icon: '⚡', baseCostUsd: 25000, dailyYieldRate: 0.0028, synergyWith: 'mineracao', desc: 'Usinas, reservas e redes de transmissão soberanas.' },
  { id: 'mineracao', name: 'Mineração & Metais', icon: '⛏', baseCostUsd: 32000, dailyYieldRate: 0.0030, synergyWith: 'logistica', desc: 'Ouro, cobre, lítio e terras raras estratégicas.' },
  { id: 'logistica', name: 'Portos & Logística', icon: '⚓', baseCostUsd: 28000, dailyYieldRate: 0.0027, synergyWith: 'tecnologia', desc: 'Terminais marítimos, ferrovias e rotas intercontinentais.' },
  { id: 'tecnologia', name: 'Tech & Semicondutores', icon: '◈', baseCostUsd: 48000, dailyYieldRate: 0.0036, synergyWith: 'midia', desc: 'IA soberana, nuvem blindada e microeletrônica crítica.' },
  { id: 'midia', name: 'Mídia & Inteligência', icon: '◉', baseCostUsd: 40000, dailyYieldRate: 0.0029, synergyWith: 'financas', desc: 'Jornais globais, redes digitais e amplificação da Shadow Press.' },
  { id: 'financas', name: 'Bancos & Resseguros', icon: '♛', baseCostUsd: 65000, dailyYieldRate: 0.0038, synergyWith: 'energia', desc: 'Custódia privada, crédito estruturado e mesas proprietárias.' },
];

export const RIVAL_DYNASTIES = [
  {
    id: 'valenca', name: 'Casa Valença', origin: 'PT', emblem: '⚜',
    baseWealthUsd: 2800000, aggression: 0.35, focusSector: 'financas',
    color: '#c9a66b', desc: 'Linhagem ibérica secular ligada a bancos tradicionais e imóveis históricos.',
  },
  {
    id: 'kurogane', name: 'Kurogane Syndicate', origin: 'JP', emblem: '刃',
    baseWealthUsd: 6500000, aggression: 0.50, focusSector: 'tecnologia',
    color: '#8fb4c9', desc: 'Conglomerado asiático silencioso especializado em chips, robótica e portos.',
  },
  {
    id: 'sterling', name: 'Sterling-Vane Capital', origin: 'GB', emblem: '♜',
    baseWealthUsd: 11000000, aggression: 0.72, focusSector: 'midia',
    color: '#e74c3c', desc: 'Hedge fund predador de Londres. Compra empresas em crise e financia campanhas hostis.',
  },
  {
    id: 'vostok', name: 'Vostok Sovereign Trust', origin: 'SA', emblem: '◆',
    baseWealthUsd: 18500000, aggression: 0.62, focusSector: 'energia',
    color: '#e69f4c', desc: 'Barões de energia e commodities prontos para explorar choques de oferta globais.',
  },
];

export const SHADOW_CAMPAIGNS = [
  {
    id: 'rumor_down', name: 'Rumor de Crise', targetImpact: -0.12, costBaseBrl: 420, heatAdd: 14,
    durationDays: 6, direction: 'down', tag: '-12%',
    desc: 'Vaza um relatório anônimo sobre governança ou dívida oculta para derrubar a cotação.',
  },
  {
    id: 'hype_up', name: 'Hype de Mercado', targetImpact: 0.12, costBaseBrl: 460, heatAdd: 13,
    durationDays: 6, direction: 'up', tag: '+12%',
    desc: 'Planta projeções otimistas e notas de analistas para impulsionar o papel.',
  },
  {
    id: 'dossier_leak', name: 'Vazamento de Dossiê', targetImpact: -0.22, costBaseBrl: 2800, heatAdd: 26,
    durationDays: 10, direction: 'down', tag: '-22%',
    desc: 'Dossiê editorial em horário nobre. Alto impacto e severo risco de investigação.',
  },
  {
    id: 'denial', name: 'Desmentido Estratégico', targetImpact: 0.0, costBaseBrl: 900, heatAdd: -18,
    durationDays: 1, direction: 'cool', tag: '-18 CALOR',
    desc: 'Contrata colunistas aliados e advogados para esfriar o radar dos reguladores.',
  },
  {
    id: 'coordinated', name: 'Campanha Coordenada', targetImpact: 0.28, costBaseBrl: 9500, heatAdd: 34,
    durationDays: 12, direction: 'up', tag: '+28%',
    desc: 'Operação global em múltiplos portais. Move fundos institucionais e atrai atenção máxima.',
  },
  {
    id: 'narrative_war', name: 'Guerra de Narrativa', targetImpact: -0.32, costBaseBrl: 18000, heatAdd: 42,
    durationDays: 15, direction: 'down', tag: '-32% / RIVAL',
    desc: 'Ataca um ativo ou atinge diretamente um rival dinástico, destruindo confiança de credores.',
  },
];
