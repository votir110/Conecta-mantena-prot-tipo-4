// Fontes públicas, NÃO confirmadas pelos comerciantes. Campo vazio ou null = a confirmar.
// Ao alterar lojas ou produtos aqui, aumente DATA_VERSION.
const DATA_VERSION = 4;
const HOODS = ['Treze de Junho', 'Boa Esperança'];
const STATUS = ['Novo', 'Em preparo', 'Pronto', 'Concluído', 'Cancelado'];
// Só cadastre itens informados e autorizados pela loja. Preço em centavos (null = a confirmar).
// Formato: { id: 'p1', store_id: 's1', name: 'NOME DO PRODUTO', price: null, active: true }
const PRODUCTS = [];
// DEMONSTRAÇÃO: tudo abaixo é fictício. Item: nome;preço;ícone;descrição
const CAT_ICONS = { 'Mercados e mercearias':'🛒', 'Lanchonetes':'🍔', 'Restaurantes':'🍛', 'Pizzarias':'🍕', 'Padarias':'🥖', 'Açougues':'🥩', 'Hortifrutis':'🥬', 'Farmácias':'💊', 'Bebidas':'🥤', 'Roupas e variedades':'👕', 'Serviços':'💈' };
const DEMO = [
 ['Mercado Central',0,0,'🛒','#ffd36b','Compras do mês sem sair de casa.','08:00','20:00',5,'Arroz 5 kg;28.9;🍚;Arroz branco tipo 1|Feijão 1 kg;8.5;🫘;Feijão carioca|Óleo de soja;7.9;🛢️;Garrafa 900 ml|Açúcar 1 kg;4.8;🧂;Açúcar cristal|Café 500 g;19.9;☕;Torrado e moído|Leite 1 L;5.4;🥛;Integral|Macarrão;4.5;🍝;Espaguete 500 g|Detergente;2.9;🧴;500 ml|Papel higiênico;18;🧻;12 rolos'],
 ['Mercearia do Bairro',0,1,'🏪','#ffc2a1','O que faltou na cozinha, pertinho.','07:00','19:00',3,'Pão francês (6 un.);6;🥖;Do dia|Ovos (dúzia);12;🥚;Ovos brancos|Leite 1 L;5.6;🥛;Integral|Margarina;7.5;🧈;Pote 500 g|Refrigerante 2 L;10;🥤;Sabor cola|Café 250 g;11;☕;Torrado e moído|Biscoito maisena;5;🍪;Pacote 350 g|Sal 1 kg;3;🧂;Sal refinado'],
 ['Sabor da Praça',1,0,'🍔','#ffad9b','Lanches feitos na hora.','17:00','23:30',5,'X-burger;14;🍔;Pão, carne e queijo|X-salada;16;🍔;Com alface e tomate|X-bacon;19;🥓;Bacon crocante|Batata frita;14;🍟;Porção 400 g|Cachorro-quente;12;🌭;Salsicha, molho e batata palha|Suco natural;8;🧃;400 ml|Refrigerante lata;6;🥤;350 ml|Combo da praça;27;🍱;X-salada, batata e refrigerante'],
 ['Forno & Massa',3,1,'🍕','#ffb38a','Pizza de massa fina, 8 pedaços.','18:00','23:00',7,'Calabresa;42;🍕;Calabresa e cebola|Mussarela;40;🧀;Mussarela e orégano|Frango com catupiry;46;🍗;Frango desfiado|Portuguesa;48;🥚;Presunto, ovo e cebola|Quatro queijos;50;🧀;Blend de queijos|Chocolate;40;🍫;Pizza doce|Refrigerante 2 L;12;🥤;Sabor guaraná|Borda recheada;8;➕;Adicional de catupiry'],
 ['Panificadora Pão Quente',4,0,'🥐','#f7d38c','Fornadas de manhã e à tarde.','06:00','19:00',4,'Pão francês (6 un.);6;🥖;Crocante|Pão de queijo (6 un.);10;🧀;Assado na hora|Bolo de chocolate;28;🍫;Com cobertura|Bolo de cenoura;25;🥕;Com calda|Rosca doce;14;🥨;Com coco|Sonho;6;🍩;Com creme|Coxinha;7;🍗;De frango|Café coado;4;☕;Copo 200 ml'],
 ['Açougue do Campo',5,1,'🥩','#f2a5a5','Cortes preparados do seu jeito.','07:00','18:00',6,'Carne moída 1 kg;34;🥩;Moída na hora|Alcatra 1 kg;48;🥩;Em bifes ou peça|Contrafilé 1 kg;52;🥩;Para grelhar|Frango inteiro;22;🍗;Aproximadamente 2 kg|Linguiça 1 kg;24;🌭;Toscana|Costela 1 kg;32;🍖;Bovina|Coxa e sobrecoxa 1 kg;16;🍗;Resfriada|Carvão 3 kg;18;🔥;Para o churrasco'],
 ['Verde Natural',6,0,'🥬','#bfe39a','Frutas, verduras e legumes.','07:00','18:00',4,'Banana 1 kg;6;🍌;Prata|Maçã 1 kg;11;🍎;Gala|Laranja 1 kg;5;🍊;Para suco|Tomate 1 kg;8;🍅;Maduro|Alface;3.5;🥬;Unidade|Batata 1 kg;7;🥔;Lavada|Cenoura 1 kg;6;🥕;Fresca|Cebola 1 kg;6.5;🧅;Branca'],
 ['Estilo Local',9,1,'👕','#c3c8ff','Roupas e acessórios do dia a dia.','09:00','18:00',8,'Camiseta lisa;39.9;👕;Algodão, P ao GG|Camiseta estampada;49.9;👚;Informe o tamanho nas observações|Boné;35;🧢;Ajustável|Meias (3 pares);22;🧦;Cano médio|Bolsa;69;👜;Alça regulável|Óculos de sol;45;🕶️;Modelo unissex|Chinelo;30;🩴;Informe o número|Guarda-chuva;32;☂️;Compacto']
];
function seed() {
  const s = (id, name, type, category, hood, icon, color, address, o = {}) => ({ id, name, type, category, hood, icon, color, address,
    description: '', phone: '', note: '', open: '', close: '', whatsapp: '', delivery: false, pickup: false, fee: 0, featured: false, ...o });
  const stores = [
    s('s1', 'Cantinho do Salgado', 'Salgados', 'Lanchonetes', HOODS[0], '🥟', '#f29a7a', 'Rua O, 460', { phone: '(33) 98820-5944' }),
    s('s2', 'Mercearia Treze de Junho', 'Mercearia', 'Mercados e mercearias', HOODS[0], '🛒', '#f7c65a', 'Rua G, 175'),
    s('s3', 'Jocimar de Moura', 'Minimercado/Mercearia', 'Mercados e mercearias', HOODS[1], '🧺', '#9fd3a8', 'Rua Dama da Noite, 40', { note: 'Nome comercial ainda não confirmado.' }),
    s('s4', 'Pizzaria Mio Q Tem', 'Pizzaria', 'Pizzarias', '', '🍕', '#a9cbea', 'Rua Brinco de Princesa, Mantena', { phone: '(33) 98831-3916', note: 'Outra referência cadastral: Rua Crisantemo, 158, Boa Esperança.' })
  ];
  const products = PRODUCTS.map(p => ({ ...p })), cats = Object.keys(CAT_ICONS);
  DEMO.forEach(([name, c, h, icon, color, description, open, close, fee, items], n) => {
    const id = 'x' + n;
    stores.push(s(id, name, cats[c], cats[c], HOODS[h], icon, color, 'Endereço demonstrativo', { demo: true, description, open, close, fee: fee * 100, delivery: true, pickup: true, featured: [0, 2, 3].includes(n) }));
    items.split('|').forEach((t, i) => { const [pn, price, pi, desc] = t.split(';'); products.push({ id: id + '-' + i, store_id: id, name: pn, price: Math.round(price * 100), icon: pi, color, desc, active: true }); });
  });
  return { version: DATA_VERSION, stores, products, orders: [], cart: { store_id: null, items: {}, notes: '', mode: '', name: '', phone: '', address: '' } };
}
