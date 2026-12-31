// =============================================================================
// CATALOGO: PRATELEIRAS EMPILHAVEIS (14) + DECORACAO DE PRATELEIRA (18) = 32 ITENS
// =============================================================================
export const SHELVES_DECOR_CATALOG = [
  // ===========================================================================
  // A. PRATELEIRAS DE PAREDE (11 itens)
  // back face flush at z = 0 protruding forward into +Z, surfaceHeights rel. to y = 0
  // ===========================================================================
  { id: 'shf_flutuante_60', name: 'Prateleira Flutuante 60 cm', cat: 'wall', placement: 'wall', w: 0.60, d: 0.22, h: 0.04, dims: '60×22 cm', defaultColor: '#c8a97e', defaultY: 1.55, isSurface: true, surfaceHeight: 0.02, surfaceHeights: [0.02] },
  { id: 'shf_flutuante_90', name: 'Prateleira Flutuante 90 cm', cat: 'wall', placement: 'wall', w: 0.90, d: 0.24, h: 0.04, dims: '90×24 cm', defaultColor: '#c8a97e', defaultY: 1.55, isSurface: true, surfaceHeight: 0.02, surfaceHeights: [0.02] },
  { id: 'shf_flutuante_120', name: 'Prateleira Flutuante 120 cm', cat: 'wall', placement: 'wall', w: 1.20, d: 0.24, h: 0.045, dims: '120×24 cm', defaultColor: '#8b5e3c', defaultY: 1.58, isSurface: true, surfaceHeight: 0.022, surfaceHeights: [0.022] },
  { id: 'shf_mao_francesa_dourada', name: 'Prateleira Mão Francesa Dourada', cat: 'wall', placement: 'wall', w: 0.85, d: 0.24, h: 0.22, dims: '85×24 cm', defaultColor: '#f4f4f5', defaultY: 1.55, isSurface: true, surfaceHeight: 0.09, surfaceHeights: [0.09] },
  { id: 'shf_mao_francesa_preta', name: 'Prateleira Industrial Mão Francesa', cat: 'wall', placement: 'wall', w: 0.95, d: 0.25, h: 0.24, dims: '95×25 cm', defaultColor: '#c8a97e', defaultY: 1.55, isSurface: true, surfaceHeight: 0.10, surfaceHeights: [0.10] },
  { id: 'shf_canaleta_quadros', name: 'Prateleira Canaleta p/ Quadros', cat: 'wall', placement: 'wall', w: 1.00, d: 0.14, h: 0.07, dims: '100×14 cm', defaultColor: '#f4f4f5', defaultY: 1.52, isSurface: true, surfaceHeight: -0.015, surfaceHeights: [-0.015] },
  { id: 'shf_dupla_industrial', name: 'Prateleira Dupla Industrial', cat: 'wall', placement: 'wall', w: 0.90, d: 0.24, h: 0.56, dims: '90×56 cm', defaultColor: '#c8a97e', defaultY: 1.58, isSurface: true, surfaceHeight: 0.18, surfaceHeights: [-0.20, 0.18] },
  { id: 'shf_tripla_parede', name: 'Prateleira Tripla de Parede', cat: 'wall', placement: 'wall', w: 0.85, d: 0.22, h: 0.86, dims: '85×86 cm', defaultColor: '#c8a97e', defaultY: 1.55, isSurface: true, surfaceHeight: 0.36, surfaceHeights: [-0.36, 0.0, 0.36] },
  { id: 'shf_canto_l', name: 'Prateleira de Canto em L', cat: 'wall', placement: 'wall', w: 0.50, d: 0.50, h: 0.04, dims: '50×50 cm', defaultColor: '#c8a97e', defaultY: 1.55, isSurface: true, surfaceHeight: 0.02, surfaceHeights: [0.02] },
  { id: 'shf_corda_couro', name: 'Prateleira Alça de Couro', cat: 'wall', placement: 'wall', w: 0.78, d: 0.22, h: 0.44, dims: '78×44 cm', defaultColor: '#c8a97e', defaultY: 1.58, isSurface: true, surfaceHeight: -0.14, surfaceHeights: [-0.14] },
  { id: 'shf_nicho_duplo', name: 'Nicho Duplo Aberto', cat: 'wall', placement: 'wall', w: 0.84, d: 0.24, h: 0.34, dims: '84×34 cm', defaultColor: '#f4f4f5', defaultY: 1.58, isSurface: true, surfaceHeight: 0.17, surfaceHeights: [-0.145, 0.17] },

  // ===========================================================================
  // B. ESTANTES MULTI-ANDARES DE PISO (3 itens)
  // surfaceHeights relative to y = 0 floor
  // ===========================================================================
  { id: 'shf_estante_escada_4', name: 'Estante Escada 4 Prateleiras', cat: 'storage', placement: 'floor', w: 0.72, d: 0.40, h: 1.56, dims: '72×40 cm', defaultColor: '#c8a97e', isSurface: true, surfaceHeight: 1.40, surfaceHeights: [0.22, 0.62, 1.02, 1.40] },
  { id: 'shf_estante_aberta_5', name: 'Estante Aberta 5 Andares', cat: 'storage', placement: 'floor', w: 0.92, d: 0.34, h: 1.82, dims: '92×34 cm', defaultColor: '#c8a97e', isSurface: true, surfaceHeight: 1.68, surfaceHeights: [0.16, 0.54, 0.92, 1.30, 1.68] },
  { id: 'shf_estante_baixa_2', name: 'Estante Baixa 2 Andares', cat: 'storage', placement: 'floor', w: 1.05, d: 0.34, h: 0.76, dims: '105×34 cm', defaultColor: '#f4f4f5', isSurface: true, surfaceHeight: 0.74, surfaceHeights: [0.24, 0.74] },

  // ===========================================================================
  // C. OBJETOS DECORATIVOS DE PRATELEIRA (18 itens)
  // placement: 'tabletop', base resting flush at y = 0
  // ===========================================================================
  { id: 'dec_pilha_livros', name: 'Pilha de Livros Decor', cat: 'decor', placement: 'tabletop', w: 0.24, d: 0.18, h: 0.13, dims: '24×18 cm', defaultColor: '#e5dccb' },
  { id: 'dec_livros_aparador', name: 'Livros c/ Aparador Arco', cat: 'decor', placement: 'tabletop', w: 0.28, d: 0.18, h: 0.23, dims: '28×18 cm', defaultColor: '#c8a97e' },
  { id: 'dec_vaso_donut', name: 'Vaso Cerâmica Donut Vazado', cat: 'decor', placement: 'tabletop', w: 0.19, d: 0.08, h: 0.22, dims: '19×22 cm', defaultColor: '#f4f4f5' },
  { id: 'dec_trio_pampas', name: 'Trio Vasos Capim-dos-Pampas', cat: 'decor', placement: 'tabletop', w: 0.28, d: 0.14, h: 0.36, dims: '28×36 cm', defaultColor: '#e5dccb' },
  { id: 'dec_vela_ambar', name: 'Vela Aromática Vidro Âmbar', cat: 'decor', placement: 'tabletop', w: 0.10, d: 0.10, h: 0.12, dims: 'Ø 10×12 cm', defaultColor: '#c87d55' },
  { id: 'dec_difusor_varetas', name: 'Difusor de Aromas Varetas', cat: 'decor', placement: 'tabletop', w: 0.10, d: 0.10, h: 0.24, dims: 'Ø 10×24 cm', defaultColor: '#e5dccb' },
  { id: 'dec_porta_retrato_duplo', name: 'Porta-Retratos Duplo Madeira', cat: 'decor', placement: 'tabletop', w: 0.26, d: 0.10, h: 0.20, dims: '26×20 cm', defaultColor: '#c8a97e' },
  { id: 'dec_no_escultural', name: 'Escultura Nó Orgânico', cat: 'decor', placement: 'tabletop', w: 0.16, d: 0.16, h: 0.15, dims: '16×15 cm', defaultColor: '#e5dccb' },
  { id: 'dec_arco_travertino', name: 'Arco Escultórico Travertino', cat: 'decor', placement: 'tabletop', w: 0.18, d: 0.07, h: 0.22, dims: '18×22 cm', defaultColor: '#e5dccb' },
  { id: 'dec_relogio_mesa', name: 'Relógio Retrô de Mesa', cat: 'decor', placement: 'tabletop', w: 0.16, d: 0.08, h: 0.16, dims: '16×16 cm', defaultColor: '#8aa693' },
  { id: 'dec_caixa_linho', name: 'Caixa Organizadora Linho', cat: 'decor', placement: 'tabletop', w: 0.26, d: 0.19, h: 0.13, dims: '26×19 cm', defaultColor: '#e5dccb' },
  { id: 'dec_abajur_cogumelo', name: 'Mini Abajur Cogumelo', cat: 'lighting', placement: 'tabletop', w: 0.18, d: 0.18, h: 0.24, dims: 'Ø 18×24 cm', defaultColor: '#ffddaa', isLight: true },
  { id: 'dec_globo_minimal', name: 'Globo Terrestre Minimalista', cat: 'decor', placement: 'tabletop', w: 0.18, d: 0.16, h: 0.26, dims: 'Ø 16×26 cm', defaultColor: '#e5dccb' },
  { id: 'dec_incensario', name: 'Incensário Canoa Madeira', cat: 'decor', placement: 'tabletop', w: 0.24, d: 0.06, h: 0.08, dims: '24×6 cm', defaultColor: '#8b5e3c' },
  { id: 'dec_busto_ceramica', name: 'Vaso Escultórico Minimalista', cat: 'decor', placement: 'tabletop', w: 0.14, d: 0.14, h: 0.24, dims: '14×24 cm', defaultColor: '#f4f4f5' },
  { id: 'dec_bule_canecas', name: 'Conjunto Bule e Canecas', cat: 'decor', placement: 'tabletop', w: 0.28, d: 0.18, h: 0.16, dims: '28×16 cm', defaultColor: '#e5dccb' },
  { id: 'dec_espelho_mesa', name: 'Espelho de Mesa Orgânico', cat: 'decor', placement: 'tabletop', w: 0.20, d: 0.08, h: 0.28, dims: '20×28 cm', defaultColor: '#c8a97e' },
  { id: 'dec_camera_vintage', name: 'Câmera Vintage Decorativa', cat: 'decor', placement: 'tabletop', w: 0.16, d: 0.11, h: 0.11, dims: '16×11 cm', defaultColor: '#1e293b' }
];
